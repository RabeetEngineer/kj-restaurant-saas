'use client';

import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useCallback,
  useEffect,
} from 'react';
import { CartTotals, Order, OrderItem, OrderStatus } from './types';
import { INITIAL_CART, INITIAL_ORDERS } from './constants';
import { buildOrderLine, mergeOrderLine, nextOrderId } from './utils';
import { useTenant } from '@/features/tenants';
import { MenuItem, MenuPortion, MenuAddon } from '@/features/menu';
import {
  supabase,
  isSupabaseConfigured,
  DbOrder,
  DbOrderItem,
  mapDbOrderToOrder,
} from '@/shared/lib/supabase';

export interface AddToCartOptions {
  portion?: MenuPortion;
  addons?: MenuAddon[];
  qty?: number;
}

interface OrdersContextValue {
  orders: Order[];
  setOrders: React.Dispatch<React.SetStateAction<Order[]>>;
  cart: OrderItem[];
  selectedTable: string;
  setSelectedTable: (tbl: string) => void;
  posSelectedTable: string;
  setPosSelectedTable: (tbl: string) => void;
  customerName: string;
  setCustomerName: (name: string) => void;
  kitchenNotes: string;
  setKitchenNotes: (notes: string) => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (item: MenuItem, options?: AddToCartOptions) => void;
  /** Adjust quantity of a cart line by its lineKey (falls back to item id). */
  updateCartQty: (lineKey: string, delta: number) => void;
  cartTotals: CartTotals;
  /** Creates a live KDS/POS ticket from the cart; returns the new order id. */
  handlePlaceCustomerOrder: () => string | null;
  advanceOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
  activeKitchenCount: number;
  openBillsCount: number;
}

function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

const OrdersContext = createContext<OrdersContextValue | undefined>(undefined);

export function OrdersProvider({ children }: { children: React.ReactNode }) {
  const { tenant, getItemPrice, triggerToast } = useTenant();

  const [orders, setOrders] = useState<Order[]>(() =>
    INITIAL_ORDERS.map((o) => ({
      ...o,
      createdAt: Date.now() - o.createdAtMinutesAgo * 60000,
    }))
  );
  const [selectedTable, setSelectedTable] = useState<string>('Table 05');
  const [posSelectedTable, setPosSelectedTable] = useState<string>('Table 03');
  const [cart, setCart] = useState<OrderItem[]>(INITIAL_CART);
  const [customerName, setCustomerName] = useState<string>('');
  const [kitchenNotes, setKitchenNotes] = useState<string>('');
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);

  // Fetch initial orders from Supabase PostgreSQL + subscribe to Realtime changes
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const client = supabase;
    let cancelled = false;

    const fetchOrdersFromDb = async () => {
      try {
        const orderQuery = client
          .from('orders')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50);

        if (isUuid(tenant.id)) {
          orderQuery.eq('restaurant_id', tenant.id);
        }

        const { data: orderRows, error: orderErr } = await orderQuery;

        if (cancelled) return;
        if (orderErr || !Array.isArray(orderRows) || orderRows.length === 0) {
          // Automatic fallback to demo orders if table is empty or unprovisioned
          return;
        }

        const dbOrders = orderRows as DbOrder[];
        const orderIds = dbOrders.map((o) => o.id);

        const { data: itemRows } = await client
          .from('order_items')
          .select('*')
          .in('order_id', orderIds);

        if (cancelled) return;
        const dbItems = (itemRows || []) as DbOrderItem[];
        const itemsByOrder = new Map<string, DbOrderItem[]>();
        dbItems.forEach((it) => {
          const list = itemsByOrder.get(it.order_id) || [];
          list.push(it);
          itemsByOrder.set(it.order_id, list);
        });

        const mapped = dbOrders.map((o) =>
          mapDbOrderToOrder(o, itemsByOrder.get(o.id) || [])
        );
        setOrders(mapped);
      } catch {
        // Automatic fallback to demo mode on error
      }
    };

    void fetchOrdersFromDb();

    // Subscribe to Supabase Realtime on orders and order_items
    const channel = client
      .channel(`realtime-orders-${tenant.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => {
          if (payload.eventType === 'UPDATE') {
            const updatedRow = payload.new as DbOrder;
            if (
              isUuid(tenant.id) &&
              updatedRow.restaurant_id &&
              updatedRow.restaurant_id !== tenant.id
            ) {
              return;
            }
            setOrders((prev) =>
              prev.map((o) =>
                o.id === updatedRow.order_code || o.id === updatedRow.id
                  ? { ...o, status: updatedRow.status, notes: updatedRow.notes || o.notes }
                  : o
              )
            );
          } else if (payload.eventType === 'INSERT') {
            void fetchOrdersFromDb();
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'order_items' },
        () => {
          void fetchOrdersFromDb();
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      void client.removeChannel(channel);
    };
  }, [tenant.id]);

  const activeKitchenCount = useMemo(
    () => orders.filter((o) => o.status === 'pending' || o.status === 'preparing').length,
    [orders]
  );

  const openBillsCount = useMemo(
    () => orders.filter((o) => o.status !== 'completed').length,
    [orders]
  );

  const addToCart = useCallback((item: MenuItem, options: AddToCartOptions = {}) => {
    if (!item.available) return;
    if ((options.qty ?? 1) < 1) return;
    const line = buildOrderLine(item, options);
    setCart((prev) => mergeOrderLine(prev, line));
  }, []);

  const updateCartQty = useCallback((lineKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => ((c.lineKey ?? c.id) === lineKey ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  }, []);

  const cartTotals = useMemo<CartTotals>(() => {
    const subtotal = cart.reduce((sum, item) => sum + getItemPrice(item) * item.qty, 0);
    const serviceCharge = Math.round((subtotal * (tenant.serviceChargeRate || 0)) / 100);
    const tax = Math.round((subtotal * tenant.taxRate) / 100);
    const total = subtotal + serviceCharge + tax;
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    return { subtotal, serviceCharge, tax, total, count };
  }, [cart, getItemPrice, tenant]);

  const handlePlaceCustomerOrder = useCallback((): string | null => {
    if (cart.length === 0) return null;
    const newOrderId = nextOrderId(orders);
    const newOrder: Order = {
      id: newOrderId,
      table: selectedTable,
      orderType: selectedTable === 'Takeaway' ? 'Takeaway' : 'Dine-In',
      customerName: customerName.trim() || 'Walk-In Guest',
      status: 'pending',
      createdAtMinutesAgo: 0,
      createdAt: Date.now(),
      notes: kitchenNotes.trim(),
      items: [...cart],
    };

    const itemsSnapshot = [...cart];
    const totalsSnapshot = { ...cartTotals };

    setOrders((prev) => [newOrder, ...prev]);
    setCart([]);
    setKitchenNotes('');
    setIsCartOpen(false);
    setPosSelectedTable(selectedTable);

    // Persist order & order_items to Supabase PostgreSQL when connected
    if (supabase && isUuid(tenant.id)) {
      void (async () => {
        try {
          const { data: insertedOrder, error: orderErr } = await supabase
            .from('orders')
            .insert({
              restaurant_id: tenant.id,
              order_code: newOrderId,
              table_label: selectedTable,
              order_type: newOrder.orderType,
              customer_name: newOrder.customerName,
              status: 'pending',
              notes: newOrder.notes || null,
              discount_percent: 0,
              service_charge_amount: totalsSnapshot.serviceCharge,
              tax_amount: totalsSnapshot.tax,
              total_amount: totalsSnapshot.total,
            })
            .select('*')
            .single();

          if (!orderErr && insertedOrder) {
            const dbOrderId = (insertedOrder as DbOrder).id;
            await supabase.from('order_items').insert(
              itemsSnapshot.map((line) => ({
                order_id: dbOrderId,
                menu_item_id: isUuid(line.id) ? line.id : null,
                item_name: line.name,
                selected_portion: line.selectedPortion || null,
                selected_addons: (line.selectedAddons || []).map((label) => ({ label })),
                quantity: line.qty,
                unit_price: line.pricePKR,
              }))
            );
          }
        } catch {
          // graceful fallback to local state
        }
      })();
    }

    triggerToast(
      `Order ${newOrderId} Sent to Kitchen!`,
      `${selectedTable} • Live synced with Kitchen KDS & Counter POS.`
    );
    return newOrderId;
  }, [cart, cartTotals, orders, selectedTable, customerName, kitchenNotes, tenant.id, triggerToast]);

  const advanceOrderStatus = useCallback(
    (orderId: string, nextStatus: OrderStatus) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
      );

      if (supabase) {
        void (async () => {
          try {
            if (isUuid(orderId)) {
              await supabase.from('orders').update({ status: nextStatus }).eq('id', orderId);
            } else {
              await supabase
                .from('orders')
                .update({ status: nextStatus })
                .eq('order_code', orderId);
            }
          } catch {
            // graceful fallback
          }
        })();
      }

      const statusLabels: Record<string, string> = {
        preparing: 'Started Cooking',
        ready: 'Marked Ready for Pickup',
        completed: 'Marked Served & Settled',
      };
      triggerToast(`${orderId} Updated`, statusLabels[nextStatus] || nextStatus);
    },
    [triggerToast]
  );

  const value = useMemo<OrdersContextValue>(
    () => ({
      orders,
      setOrders,
      cart,
      selectedTable,
      setSelectedTable,
      posSelectedTable,
      setPosSelectedTable,
      customerName,
      setCustomerName,
      kitchenNotes,
      setKitchenNotes,
      isCartOpen,
      setIsCartOpen,
      addToCart,
      updateCartQty,
      cartTotals,
      handlePlaceCustomerOrder,
      advanceOrderStatus,
      activeKitchenCount,
      openBillsCount,
    }),
    [
      orders,
      cart,
      selectedTable,
      posSelectedTable,
      customerName,
      kitchenNotes,
      isCartOpen,
      addToCart,
      updateCartQty,
      cartTotals,
      handlePlaceCustomerOrder,
      advanceOrderStatus,
      activeKitchenCount,
      openBillsCount,
    ]
  );

  return <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>;
}

export function useOrders() {
  const ctx = useContext(OrdersContext);
  if (!ctx) {
    throw new Error('useOrders must be used within an OrdersProvider');
  }
  return ctx;
}
