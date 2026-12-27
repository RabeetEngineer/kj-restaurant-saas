'use client';

import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useCallback,
  useEffect,
} from 'react';
import { CartTotals, Order, OrderItem, OrderStatus, PaymentStatus } from './types';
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
  note?: string;
}

export interface PlaceCustomerOrderOptions {
  isTableQrMode?: boolean;
  orderType?: Order['orderType'];
  customerPhone?: string;
  deliveryAddress?: string;
  keepCartOpenOnSuccess?: boolean;
  onError?: (message: string) => void;
}

export interface PublicOrderReceipt {
  orderId: string;
  orderCode: string;
  trackingToken: string;
  table: string;
  orderType: Order['orderType'];
  status: OrderStatus;
}

export interface CollectPaymentInput {
  orderId: string;
  dbId?: string;
  method: string;
  amount: number;
  amountReceived?: number;
  changeDue?: number;
  recordedBy?: string | null;
}

export interface CollectPaymentResult {
  ok: boolean;
  error?: string;
  migrationNeeded?: boolean;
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
  advanceOrderStatus: (orderId: string, nextStatus: OrderStatus, extraNotes?: string) => void;
  collectOrderPayment: (input: CollectPaymentInput) => Promise<CollectPaymentResult>;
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
  const [posSelectedTable, setPosSelectedTable] = useState<string>('');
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
    let inFlight = false;

    const fetchOrdersFromDb = async (opts?: { silent?: boolean }) => {
      if (inFlight) return;
      inFlight = true;
      const silent = Boolean(opts?.silent);
      if (!silent) {
        setIsLoading(true);
        setError(null);
      }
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
          if (!silent) setIsLoading(false);
          return;
        }

        const orderIds = dbOrders.map((o) => o.id);
        const { data: itemRows, error: itemErr } = await client
          .from('order_items')
          .select('id, order_id, menu_item_id, item_name, selected_portion, selected_addons, quantity, unit_price')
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
        if (!silent) setIsLoading(false);
      } catch (err) {
        if (!cancelled && !silent) {
          setError(err instanceof Error ? err.message : 'Failed to load orders.');
          setOrders([]);
          setIsLoading(false);
        }
      } finally {
        inFlight = false;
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
              prev.map((o) => {
                if (o.id !== updatedRow.order_code && o.dbId !== updatedRow.id) return o;
                const nextPaymentStatus: PaymentStatus | undefined =
                  updatedRow.payment_status === 'paid'
                    ? 'paid'
                    : updatedRow.payment_status === 'unpaid'
                    ? 'unpaid'
                    : o.paymentStatus;
                const rawPaidAt = updatedRow.paid_at || updatedRow.settled_at;
                const nextPaidAt = rawPaidAt ? Date.parse(rawPaidAt) : o.paidAt;
                return {
                  ...o,
                  status: updatedRow.status ?? o.status,
                  notes: updatedRow.notes ?? o.notes,
                  paymentStatus: nextPaymentStatus,
                  paymentMethod: updatedRow.payment_method ?? o.paymentMethod,
                  amountReceived:
                    updatedRow.amount_received !== undefined && updatedRow.amount_received !== null
                      ? Number(updatedRow.amount_received)
                      : o.amountReceived,
                  changeDue:
                    updatedRow.change_due !== undefined && updatedRow.change_due !== null
                      ? Number(updatedRow.change_due)
                      : o.changeDue,
                  paidAt: Number.isNaN(nextPaidAt) ? o.paidAt : nextPaidAt,
                };
              })
            );
          } else if (payload.eventType === 'INSERT' || payload.eventType === 'DELETE') {
            void fetchOrdersFromDb({ silent: true });
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'order_items',
          filter: `restaurant_id=eq.${tenant.id}`,
        },
        () => {
          void fetchOrdersFromDb({ silent: true });
        }
      )
      .subscribe();

    const silentPoll = () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      void fetchOrdersFromDb({ silent: true });
    };

    const pollInterval = window.setInterval(silentPoll, 5000);
    window.addEventListener('focus', silentPoll);
    document.addEventListener('visibilitychange', silentPoll);

    return () => {
      cancelled = true;
      window.clearInterval(pollInterval);
      window.removeEventListener('focus', silentPoll);
      document.removeEventListener('visibilitychange', silentPoll);
      void client.removeChannel(channel);
    };
  }, [tenant.id, tenantLoading, authStatus, reloadTick]);

  const activeKitchenCount = useMemo(
    () => orders.filter((o) => o.status === 'pending' || o.status === 'preparing').length,
    [orders]
  );

  const openBillsCount = useMemo(
    () => orders.filter((o) => o.status !== 'completed' && o.status !== 'cancelled').length,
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

      const itemNoteParts = cart
        .filter((line) => line.note && line.note.trim().length > 0)
        .map((line) => `${line.qty}x ${line.name} (${line.note!.trim()})`);
      const combinedNotes = [kitchenNotes.trim(), ...itemNoteParts]
        .filter(Boolean)
        .join(' | ');

      const { data, error: rpcErr } = await supabase.rpc('place_public_order', {
        p_restaurant_slug: tenant.slug,
        p_table_label: resolvedTableLabel,
        p_order_type: resolvedOrderType,
        p_customer_name:
          customerName.trim() || (isTableMode ? 'Walk-In Guest' : 'Online Customer'),
        p_customer_phone: resolvedPhone || null,
        p_delivery_address: resolvedAddress || null,
        p_notes: combinedNotes || null,
        p_items: itemsPayload,
      });

      if (rpcErr || !data) {
        const message = rpcErr?.message || 'Please check your connection and try again.';
        options?.onError?.(message);
        triggerToast('Order Could Not Be Placed', message, 'error');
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
        notes: combinedNotes,
        items: [...cart],
      };

      if (authStatus === 'authenticated') {
        setOrders((prev) => [newOrder, ...prev]);
      }
      setCart([]);
      setKitchenNotes('');
      if (!options?.keepCartOpenOnSuccess) {
        setIsCartOpen(false);
      }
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
    (orderId: string, nextStatus: OrderStatus, extraNotes?: string) => {
      const prevOrders = orders;
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: nextStatus,
                ...(extraNotes !== undefined ? { notes: extraNotes } : {}),
              }
            : o
        )
      );

      if (supabase && isUuid(tenant.id)) {
        void (async () => {
          const patch: Record<string, unknown> = {
            status: nextStatus,
            updated_at: new Date().toISOString(),
          };
          if (extraNotes !== undefined) {
            patch.notes = extraNotes;
          }
          const query = supabase
            .from('orders')
            .update(patch)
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
        ready: 'Marked Ready',
        out_for_delivery: 'Dispatched for Delivery',
        completed: 'Marked Completed',
      };
      triggerToast(`${orderId} Updated`, statusLabels[nextStatus] || nextStatus);
    },
    [orders, tenant.id, triggerToast]
  );

  const collectOrderPayment = useCallback(
    async (input: CollectPaymentInput): Promise<CollectPaymentResult> => {
      const nowIso = new Date().toISOString();
      const nowMs = Date.now();
      const prevOrders = orders;
      const resolvedReceived =
        input.method === 'Cash'
          ? Math.max(0, Math.round(input.amountReceived ?? input.amount))
          : Math.round(input.amount);
      const resolvedChange =
        input.method === 'Cash'
          ? Math.max(0, Math.round(input.changeDue ?? resolvedReceived - input.amount))
          : 0;

      // Optimistically mark paid WITHOUT touching kitchen status!
      setOrders((prev) =>
        prev.map((o) =>
          o.id === input.orderId || (input.dbId && o.dbId === input.dbId)
            ? {
                ...o,
                paymentStatus: 'paid',
                paymentMethod: input.method,
                amountReceived: resolvedReceived,
                changeDue: resolvedChange,
                paidAt: nowMs,
              }
            : o
        )
      );

      if (!supabase || !isUuid(tenant.id)) {
        return { ok: true };
      }

      const db = supabase;
      const targetUuid = input.dbId && isUuid(input.dbId) ? input.dbId : undefined;
      const dbPaymentMethod: 'Cash' | 'Card' | 'JazzCash / QR' | 'Other' =
        input.method === 'Cash'
          ? 'Cash'
          : input.method === 'Card'
          ? 'Card'
          : input.method === 'JazzCash / Easypaisa' || input.method === 'JazzCash / QR'
          ? 'JazzCash / QR'
          : 'Other';

      const applyFilter = (q: ReturnType<ReturnType<typeof db.from>['update']>) => {
        const scoped = q.eq('restaurant_id', tenant.id);
        return targetUuid ? scoped.eq('id', targetUuid) : scoped.eq('order_code', input.orderId);
      };

      const fullPayload: Record<string, unknown> = {
        payment_status: 'paid',
        payment_method: input.method,
        amount_received: resolvedReceived,
        change_due: resolvedChange,
        paid_at: nowIso,
        settled_at: nowIso,
        updated_at: nowIso,
      };

      if (input.recordedBy && isUuid(input.recordedBy)) {
        fullPayload.settled_by = input.recordedBy;
      }

      let migrationNeeded = false;
      const { data: updRows, error: updErr } = await applyFilter(
        supabase.from('orders').update(fullPayload)
      ).select('id');

      if (updErr) {
        const msg = updErr.message || '';
        const isMissingColumn =
          updErr.code === 'PGRST204' ||
          updErr.code === '42703' ||
          msg.includes('payment_status') ||
          msg.includes('amount_received') ||
          msg.includes('change_due') ||
          msg.includes('paid_at');

        if (isMissingColumn) {
          migrationNeeded = true;
          const fallbackPayload: Record<string, unknown> = {
            payment_method: dbPaymentMethod,
            settled_at: nowIso,
            updated_at: nowIso,
          };
          if (input.recordedBy && isUuid(input.recordedBy)) {
            fallbackPayload.settled_by = input.recordedBy;
          }
          const { data: fbRows, error: fbErr } = await applyFilter(
            supabase.from('orders').update(fallbackPayload)
          ).select('id');

          if (fbErr || !fbRows || fbRows.length === 0) {
            setOrders(prevOrders);
            const errMsg = fbErr?.message || 'No matching order row updated.';
            triggerToast('Payment Failed', errMsg, 'error');
            return { ok: false, error: errMsg, migrationNeeded: true };
          }
        } else {
          setOrders(prevOrders);
          triggerToast('Payment Failed', msg || 'Could not record payment.', 'error');
          return { ok: false, error: msg };
        }
      } else if (!updRows || updRows.length === 0) {
        setOrders(prevOrders);
        const errMsg = 'Order not found or permission denied — payment was not saved.';
        triggerToast('Payment Failed', errMsg, 'error');
        return { ok: false, error: errMsg };
      }

      // Log into public.order_payments if we have the order UUID
      const primaryDbId =
        targetUuid || (updRows && updRows[0]?.id ? String(updRows[0].id) : undefined);
      if (primaryDbId && isUuid(primaryDbId)) {
        const { error: payErr } = await supabase.from('order_payments').insert({
          restaurant_id: tenant.id,
          order_id: primaryDbId,
          payment_method: dbPaymentMethod,
          amount: Math.round(input.amount),
          currency: tenant.currency,
          split_label: null,
          recorded_by: input.recordedBy && isUuid(input.recordedBy) ? input.recordedBy : null,
        });
        if (payErr) {
          triggerToast('Payment Log Warning', payErr.message, 'warning');
        }
      }

      if (migrationNeeded) {
        triggerToast(
          'Payment Saved (Legacy Mode)',
          'Run the SQL migration to persist cash received & change/baqaya columns.',
          'warning'
        );
      }

      return { ok: true, migrationNeeded };
    },
    [orders, tenant.currency, tenant.id, triggerToast]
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
      collectOrderPayment,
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
      collectOrderPayment,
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
