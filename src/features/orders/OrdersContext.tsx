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
import { buildOrderLine, mergeOrderLine, nextOrderId } from './utils';
import { useTenant } from '@/features/tenants';
import { useStaffSession } from '@/features/auth';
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

export interface PlaceCustomerOrderOptions {
  isTableQrMode?: boolean;
  orderType?: Order['orderType'];
  customerPhone?: string;
  deliveryAddress?: string;
}

export interface PublicOrderReceipt {
  orderId: string;
  orderCode: string;
  trackingToken: string;
  table: string;
  orderType: Order['orderType'];
  status: OrderStatus;
}

interface OrdersContextValue {
  orders: Order[];
  setOrders: React.Dispatch<React.SetStateAction<Order[]>>;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
  cart: OrderItem[];
  selectedTable: string;
  setSelectedTable: (tbl: string) => void;
  posSelectedTable: string;
  setPosSelectedTable: (tbl: string) => void;
  customerName: string;
  setCustomerName: (name: string) => void;
  customerPhone: string;
  setCustomerPhone: (phone: string) => void;
  deliveryAddress: string;
  setDeliveryAddress: (address: string) => void;
  onlineOrderMode: 'Delivery' | 'Takeaway';
  setOnlineOrderMode: (mode: 'Delivery' | 'Takeaway') => void;
  kitchenNotes: string;
  setKitchenNotes: (notes: string) => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (item: MenuItem, options?: AddToCartOptions) => void;
  updateCartQty: (lineKey: string, delta: number) => void;
  cartTotals: CartTotals;
  handlePlaceCustomerOrder: (
    options?: PlaceCustomerOrderOptions
  ) => Promise<PublicOrderReceipt | null>;
  pollPublicOrderStatus: (
    orderCode: string,
    trackingToken: string
  ) => Promise<OrderStatus | null>;
  advanceOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
  activeKitchenCount: number;
  openBillsCount: number;
}

function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

const OrdersContext = createContext<OrdersContextValue | undefined>(undefined);

export function OrdersProvider({ children }: { children: React.ReactNode }) {
  const { tenant, isLoading: tenantLoading, getItemPrice, triggerToast } = useTenant();
  const { status: authStatus } = useStaffSession();

  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const [selectedTable, setSelectedTable] = useState<string>('Table 01');
  const [posSelectedTable, setPosSelectedTable] = useState<string>('Table 01');
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [deliveryAddress, setDeliveryAddress] = useState<string>('');
  const [onlineOrderMode, setOnlineOrderMode] = useState<'Delivery' | 'Takeaway'>('Delivery');
  const [kitchenNotes, setKitchenNotes] = useState<string>('');
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);

  const refetch = useCallback(() => setReloadTick((n) => n + 1), []);

  useEffect(() => {
    if (tenantLoading || authStatus === 'loading') {
      setIsLoading(true);
      return;
    }

    // Only authenticated staff can list all restaurant orders; public guests use get_public_order_status RPC.
    if (authStatus !== 'authenticated') {
      setIsLoading(false);
      setOrders([]);
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setIsLoading(false);
      setError('Database connection is not configured.');
      setOrders([]);
      return;
    }

    if (!isUuid(tenant.id)) {
      setIsLoading(false);
      setOrders([]);
      return;
    }

    const client = supabase;
    let cancelled = false;

    const fetchOrdersFromDb = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const { data: orderRows, error: orderErr } = await client
          .from('orders')
          .select('*')
          .eq('restaurant_id', tenant.id)
          .order('created_at', { ascending: false })
          .limit(100);

        if (cancelled) return;
        if (orderErr) throw orderErr;

        const dbOrders = (orderRows || []) as DbOrder[];
        if (dbOrders.length === 0) {
          setOrders([]);
          setIsLoading(false);
          return;
        }

        const orderIds = dbOrders.map((o) => o.id);
        const { data: itemRows, error: itemErr } = await client
          .from('order_items')
          .select('*')
          .eq('restaurant_id', tenant.id)
          .in('order_id', orderIds);

        if (cancelled) return;
        if (itemErr) throw itemErr;

        const dbItems = (itemRows || []) as DbOrderItem[];
        const itemsByOrder = new Map<string, DbOrderItem[]>();
        dbItems.forEach((it) => {
          const list = itemsByOrder.get(it.order_id) || [];
          list.push(it);
          itemsByOrder.set(it.order_id, list);
        });

        setOrders(dbOrders.map((o) => mapDbOrderToOrder(o, itemsByOrder.get(o.id) || [])));
        setIsLoading(false);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load orders.');
          setOrders([]);
          setIsLoading(false);
        }
      }
    };

    void fetchOrdersFromDb();

    const channel = client
      .channel(`realtime-orders-${tenant.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `restaurant_id=eq.${tenant.id}`,
        },
        (payload) => {
          if (payload.eventType === 'UPDATE') {
            const updatedRow = payload.new as DbOrder;
            if (updatedRow.restaurant_id && updatedRow.restaurant_id !== tenant.id) return;
            setOrders((prev) =>
              prev.map((o) =>
                o.id === updatedRow.order_code || o.dbId === updatedRow.id
                  ? { ...o, status: updatedRow.status, notes: updatedRow.notes || o.notes }
                  : o
              )
            );
          } else if (payload.eventType === 'INSERT') {
            void fetchOrdersFromDb();
          }
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      void client.removeChannel(channel);
    };
  }, [tenant.id, tenantLoading, authStatus, reloadTick]);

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

  const handlePlaceCustomerOrder = useCallback(
    async (options?: PlaceCustomerOrderOptions): Promise<PublicOrderReceipt | null> => {
      if (cart.length === 0 || !supabase || !tenant.slug) return null;

      const isTableMode = options?.isTableQrMode ?? true;
      const resolvedOrderType: Order['orderType'] = isTableMode
        ? selectedTable === 'Takeaway'
          ? 'Takeaway'
          : 'Dine-In'
        : options?.orderType || onlineOrderMode;

      const resolvedTableLabel = isTableMode
        ? selectedTable
        : resolvedOrderType === 'Delivery'
        ? 'Online Delivery'
        : 'Online Pickup';

      const resolvedPhone = (options?.customerPhone ?? customerPhone).trim();
      const resolvedAddress =
        resolvedOrderType === 'Delivery'
          ? (options?.deliveryAddress ?? deliveryAddress).trim()
          : '';

      const itemsPayload = cart.map((line) => ({
        menu_item_id: line.id,
        qty: line.qty,
        selected_portion: line.selectedPortion || null,
        selected_addons: line.selectedAddons || [],
      }));

      const { data, error: rpcErr } = await supabase.rpc('place_public_order', {
        p_restaurant_slug: tenant.slug,
        p_table_label: resolvedTableLabel,
        p_order_type: resolvedOrderType,
        p_customer_name:
          customerName.trim() || (isTableMode ? 'Walk-In Guest' : 'Online Customer'),
        p_customer_phone: resolvedPhone || null,
        p_delivery_address: resolvedAddress || null,
        p_notes: kitchenNotes.trim() || null,
        p_items: itemsPayload,
      });

      if (rpcErr || !data) {
        triggerToast(
          'Order Could Not Be Placed',
          rpcErr?.message || 'Please check your connection and try again.',
          'error'
        );
        return null;
      }

      const result = data as {
        order_id: string;
        order_code: string;
        tracking_token: string;
      };

      const newOrder: Order = {
        id: result.order_code || nextOrderId(orders),
        dbId: result.order_id,
        table: resolvedTableLabel,
        orderType: resolvedOrderType,
        customerName:
          customerName.trim() || (isTableMode ? 'Walk-In Guest' : 'Online Customer'),
        customerPhone: resolvedPhone || undefined,
        deliveryAddress: resolvedAddress || undefined,
        status: 'pending',
        createdAtMinutesAgo: 0,
        createdAt: Date.now(),
        notes: kitchenNotes.trim(),
        items: [...cart],
      };

      if (authStatus === 'authenticated') {
        setOrders((prev) => [newOrder, ...prev]);
      }
      setCart([]);
      setKitchenNotes('');
      setIsCartOpen(false);
      if (isTableMode) {
        setPosSelectedTable(selectedTable);
      }

      triggerToast(
        `Order ${newOrder.id} Received!`,
        isTableMode
          ? `${selectedTable} • Live synced with Kitchen KDS & Counter POS.`
          : `${resolvedOrderType} order placed by ${newOrder.customerName}.`
      );

      return {
        orderId: result.order_id,
        orderCode: newOrder.id,
        trackingToken: result.tracking_token,
        table: resolvedTableLabel,
        orderType: resolvedOrderType,
        status: 'pending',
      };
    },
    [
      cart,
      orders,
      selectedTable,
      onlineOrderMode,
      customerName,
      customerPhone,
      deliveryAddress,
      kitchenNotes,
      tenant.slug,
      authStatus,
      triggerToast,
    ]
  );

  const pollPublicOrderStatus = useCallback(
    async (orderCode: string, trackingToken: string): Promise<OrderStatus | null> => {
      if (!supabase || !orderCode || !trackingToken) return null;
      const { data, error: rpcErr } = await supabase.rpc('get_public_order_status', {
        p_order_code: orderCode,
        p_tracking_token: trackingToken,
      });
      if (rpcErr || !data) return null;
      const parsed = data as { status?: OrderStatus };
      return parsed.status ?? null;
    },
    []
  );

  const advanceOrderStatus = useCallback(
    (orderId: string, nextStatus: OrderStatus) => {
      const prevOrders = orders;
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
      );

      if (supabase && isUuid(tenant.id)) {
        void (async () => {
          const query = supabase
            .from('orders')
            .update({ status: nextStatus, updated_at: new Date().toISOString() })
            .eq('restaurant_id', tenant.id);
          const { error: updErr } = isUuid(orderId)
            ? await query.eq('id', orderId)
            : await query.eq('order_code', orderId);
          if (updErr) {
            setOrders(prevOrders);
            triggerToast('Status Update Failed', updErr.message, 'error');
          }
        })();
      }

      const statusLabels: Record<string, string> = {
        pending: 'Moved back to Pending',
        preparing: 'Started Cooking',
        ready: 'Marked Ready for Pickup',
        completed: 'Marked Served & Settled',
      };
      triggerToast(`${orderId} Updated`, statusLabels[nextStatus] || nextStatus);
    },
    [orders, tenant.id, triggerToast]
  );

  const value = useMemo<OrdersContextValue>(
    () => ({
      orders,
      setOrders,
      isLoading,
      error,
      refetch,
      cart,
      selectedTable,
      setSelectedTable,
      posSelectedTable,
      setPosSelectedTable,
      customerName,
      setCustomerName,
      customerPhone,
      setCustomerPhone,
      deliveryAddress,
      setDeliveryAddress,
      onlineOrderMode,
      setOnlineOrderMode,
      kitchenNotes,
      setKitchenNotes,
      isCartOpen,
      setIsCartOpen,
      addToCart,
      updateCartQty,
      cartTotals,
      handlePlaceCustomerOrder,
      pollPublicOrderStatus,
      advanceOrderStatus,
      activeKitchenCount,
      openBillsCount,
    }),
    [
      orders,
      isLoading,
      error,
      refetch,
      cart,
      selectedTable,
      posSelectedTable,
      customerName,
      customerPhone,
      deliveryAddress,
      onlineOrderMode,
      kitchenNotes,
      isCartOpen,
      addToCart,
      updateCartQty,
      cartTotals,
      handlePlaceCustomerOrder,
      pollPublicOrderStatus,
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
