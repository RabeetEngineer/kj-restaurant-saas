'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTenant } from '@/features/tenants';
import { useStaffSession } from '@/features/auth';
import { useMenu, ItemCustomizerModal } from '@/features/menu';
import type { MenuItem } from '@/features/menu';
import {
  useOrders,
  buildOrderLine,
  mergeOrderLine,
  nextOrderId,
  nextOrderCodeFromList,
  extractOrderCodeNumber,
  incrementOrderCode,
  extractOrderWaiter,
  withOrderWaiter,
  type AddToCartOptions,
  type Order,
  type OrderItem,
} from '@/features/orders';
import { supabase } from '@/shared/lib/supabase';
import { ErrorState, SkeletonState } from '@/shared/components/ui/states';
import type {
  HeldOrder,
  PaymentCollectionResult,
  PaymentMethod,
  PosCustomer,
  PosOrderType,
  PosViewTab,
  SettledReceiptOrder,
} from './types';
import {
  buildWhatsAppUrl,
  calculatePosBillSummary,
  getWhatsAppBillText,
  isLocalDraftOrder,
  normalizeWhatsAppNumber,
  toDbOrderPaymentMethod,
} from './utils';
import {
  PosRecentOrdersStrip,
  PosCatalogGrid,
  PosCategorySidebar,
  PosActiveBillPanel,
  PosTablesView,
  SplitBillModal,
  PosReceiptModal,
  HeldOrdersModal,
  CollectPaymentModal,
} from './components';

function isUuid(id?: string): id is string {
  return Boolean(id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id));
}

export function PosTerminal() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { tenant, featureFlags, getItemPrice, formatMoney, triggerToast } = useTenant();
  const { staffUserId } = useStaffSession();
  const {
    menu,
    categories,
    categoryRecords,
    tables,
    isLoading: menuLoading,
    error: menuError,
    refetch: refetchMenu,
  } = useMenu();
  const {
    orders,
    setOrders,
    isLoading: ordersLoading,
    error: ordersError,
    refetch: refetchOrders,
    collectOrderPayment,
    posSelectedTable,
    setPosSelectedTable,
  } = useOrders();

  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [applyTax, setApplyTax] = useState<boolean>(true);
  const [applyService, setApplyService] = useState<boolean>(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [orderType, setOrderType] = useState<PosOrderType>('Dine-In');
  const [guestPhone, setGuestPhone] = useState<string>('');
  const [waiterName, setWaiterName] = useState<string>('Counter Staff');
  const [selectedCustomer, setSelectedCustomer] = useState<PosCustomer | null>(null);
  const [localSavedCustomers, setLocalSavedCustomers] = useState<PosCustomer[] | null>(null);
  const [draftOrder, setDraftOrder] = useState<Order | null>(null);
  const submittingOrderRef = useRef<boolean>(false);

  useEffect(() => {
    setLocalSavedCustomers(null);
    setDraftOrder(null);
    setMinOrderFloor(1040);
  }, [tenant.id]);
  const [receipt, setReceipt] = useState<SettledReceiptOrder | null>(null);
  const [splitOpen, setSplitOpen] = useState<boolean>(false);
  const [collectTarget, setCollectTarget] = useState<{
    order: Order;
    total: number;
    isCurrentBill: boolean;
  } | null>(null);
  const [collectingPayment, setCollectingPayment] = useState<boolean>(false);
  const [customizing, setCustomizing] = useState<MenuItem | null>(null);
  const [category, setCategory] = useState<string>('All');
  const [query, setQuery] = useState<string>('');
  const [isUrdu, setIsUrdu] = useState<boolean>(false);
  const [isFreshCart, setIsFreshCart] = useState<boolean>(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [minOrderFloor, setMinOrderFloor] = useState<number>(1040);
  const [heldOrders, setHeldOrders] = useState<HeldOrder[]>([]);
  const [heldModalOpen, setHeldModalOpen] = useState<boolean>(false);
  const [floorTableLabels, setFloorTableLabels] = useState<string[]>([]);

  const activeTab: PosViewTab = searchParams?.get('tab') === 'tables' ? 'tables' : 'terminal';

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const key = `kj-tables-meta-${tenant.id || 'default'}`;
    const readFloorTables = () => {
      try {
        const raw = window.localStorage.getItem(key);
        if (!raw) {
          setFloorTableLabels([]);
          return;
        }
        const parsed = JSON.parse(raw) as Array<{ label?: string }>;
        setFloorTableLabels(
          Array.isArray(parsed)
            ? parsed
                .map((m) => (typeof m?.label === 'string' ? m.label.trim() : ''))
                .filter(Boolean)
            : []
        );
      } catch {
        setFloorTableLabels([]);
      }
    };
    readFloorTables();
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) readFloorTables();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [tenant.id, activeTab]);

  // Combine Supabase restaurant_tables with tables added in the Table Floor Map UI,
  // excluding synthetic Takeaway / Delivery entries so only real dining tables appear.
  const availableTables = useMemo(() => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const raw of [...tables, ...floorTableLabels]) {
      const label = raw.trim();
      const lower = label.toLowerCase();
      if (!label || lower.includes('takeaway') || lower.includes('delivery')) continue;
      if (!seen.has(lower)) {
        seen.add(lower);
        result.push(label);
      }
    }
    return result;
  }, [tables, floorTableLabels]);

  const heldStorageKey = tenant.id ? `kj_held_orders_${tenant.id}` : '';

  useEffect(() => {
    if (typeof window === 'undefined' || !heldStorageKey) {
      setHeldOrders([]);
      return;
    }
    try {
      const raw = window.localStorage.getItem(heldStorageKey);
      if (!raw) {
        setHeldOrders([]);
        return;
      }
      const parsed = JSON.parse(raw) as unknown;
      setHeldOrders(Array.isArray(parsed) ? (parsed as HeldOrder[]) : []);
    } catch {
      setHeldOrders([]);
    }
  }, [heldStorageKey]);

  const persistHeldOrders = (next: HeldOrder[]) => {
    setHeldOrders(next);
    if (typeof window === 'undefined' || !heldStorageKey) return;
    try {
      window.localStorage.setItem(heldStorageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors gracefully
    }
  };

  const handleTabChange = (tab: PosViewTab) => {
    router.replace(tab === 'tables' ? '/pos?tab=tables' : '/pos', { scroll: false });
  };

  // Observe document lang/dir so Urdu category/dish names react live to LanguageToggle
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncLang = () => {
      setIsUrdu(document.documentElement.getAttribute('lang') === 'ur');
    };
    syncLang();
    const observer = new MutationObserver(syncLang);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['lang', 'dir'],
    });
    return () => observer.disconnect();
  }, []);

  const tableOrders = useMemo(() => {
    if (isFreshCart) return [];
    const isActive = (o: Order) => o.status !== 'completed' && o.status !== 'cancelled';
    if (posSelectedTable) {
      return orders.filter((o) => o.table === posSelectedTable && isActive(o));
    }
    if (selectedOrderId) {
      return orders.filter(
        (o) => (o.id === selectedOrderId || o.dbId === selectedOrderId) && isActive(o)
      );
    }
    return [];
  }, [orders, posSelectedTable, selectedOrderId, isFreshCart]);

  const bill: Order | null = useMemo(() => {
    if (isFreshCart) return null;
    if (tableOrders.length > 0) {
      const primary = tableOrders[0];
      const items = tableOrders.reduce<OrderItem[]>(
        (acc, o) => o.items.reduce((a, line) => mergeOrderLine(a, { ...line }), acc),
        []
      );
      return {
        ...primary,
        items,
        notes: tableOrders
          .map((o) => o.notes)
          .filter(Boolean)
          .join(' | '),
      };
    }
    return draftOrder;
  }, [isFreshCart, tableOrders, draftOrder]);

  const itemQuantities = useMemo(() => {
    const map: Record<string, number> = {};
    if (bill) {
      for (const line of bill.items) {
        map[line.id] = (map[line.id] || 0) + line.qty;
      }
    }
    return map;
  }, [bill]);

  const summary = useMemo(
    () =>
      calculatePosBillSummary(
        bill,
        discountPercent,
        applyTax,
        tenant.taxRate,
        getItemPrice,
        applyService ? tenant.serviceChargeRate : 0
      ),
    [
      bill,
      discountPercent,
      applyTax,
      applyService,
      tenant.taxRate,
      tenant.serviceChargeRate,
      getItemPrice,
    ]
  );

  useEffect(() => {
    setDiscountPercent(0);
  }, [posSelectedTable]);

  // Merge Supabase-persisted tenant customers with distinct non-generic customers from orders
  const availableCustomers = useMemo<PosCustomer[]>(() => {
    const map = new Map<string, PosCustomer>();
    const skipNames = new Set([
      '',
      'pos counter guest',
      'walk-in guest',
      'walk in guest',
      'online customer',
    ]);
    for (const c of localSavedCustomers ?? tenant.savedCustomers ?? []) {
      const key = c.name.trim().toLowerCase();
      if (!skipNames.has(key) && !map.has(key)) {
        map.set(key, c);
      }
    }
    for (const o of orders) {
      const name = (o.customerName || '').trim();
      const key = name.toLowerCase();
      if (!skipNames.has(key) && !map.has(key)) {
        map.set(key, {
          name,
          phone: o.customerPhone || undefined,
          address: o.deliveryAddress || undefined,
        });
      }
    }
    return Array.from(map.values());
  }, [localSavedCustomers, tenant.savedCustomers, orders]);

  // Sync selected customer and waiter when switching to a different active bill
  const activeBillId = bill?.id || '';
  useEffect(() => {
    if (!bill) {
      setSelectedCustomer(null);
      setWaiterName('Counter Staff');
      return;
    }
    const existingWaiter = extractOrderWaiter(bill.notes);
    setWaiterName(existingWaiter || 'Counter Staff');

    const name = (bill.customerName || '').trim();
    const isGeneric =
      !name ||
      name.toLowerCase() === 'pos counter guest' ||
      name.toLowerCase() === 'walk-in guest';
    if (isGeneric) {
      setSelectedCustomer(null);
    } else {
      setSelectedCustomer({
        name,
        phone: bill.customerPhone || undefined,
        address: bill.deliveryAddress || undefined,
      });
      if (bill.customerPhone) setGuestPhone(bill.customerPhone);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBillId]);

  const handleWaiterChange = async (nextWaiter: string) => {
    setWaiterName(nextWaiter);
    if (tableOrders.length === 0) {
      setDraftOrder((prev) =>
        prev ? { ...prev, notes: withOrderWaiter(prev.notes, nextWaiter) } : prev
      );
      return;
    }

    const targetOrder = tableOrders[0];
    const nextNotes = withOrderWaiter(targetOrder.notes, nextWaiter);
    const prevOrders = orders;

    setOrders((prev) =>
      prev.map((o) => (o.id === targetOrder.id ? { ...o, notes: nextNotes } : o))
    );

    if (supabase && isUuid(tenant.id) && isUuid(targetOrder.dbId)) {
      const { error: updErr } = await supabase
        .from('orders')
        .update({ notes: nextNotes, updated_at: new Date().toISOString() })
        .eq('restaurant_id', tenant.id)
        .eq('id', targetOrder.dbId);
      if (updErr) {
        setOrders(prevOrders);
        triggerToast('Waiter Save Failed', updErr.message, 'error');
      }
    }
  };

  const handleSelectCustomer = async (
    customer: PosCustomer,
    options?: { isNewOrEdited?: boolean }
  ) => {
    const trimmedName = customer.name.trim();
    if (!trimmedName) return;
    const normalized: PosCustomer = {
      name: trimmedName,
      phone: customer.phone?.trim() || undefined,
      address: customer.address?.trim() || undefined,
    };

    setSelectedCustomer(normalized);
    if (normalized.phone) {
      setGuestPhone(normalized.phone);
    }

    // Only persist to the restaurant's saved_customers list when adding a NEW or edited customer.
    // Selecting an existing customer never triggers a DB write to public.restaurants.
    if (options?.isNewOrEdited && isUuid(tenant.id)) {
      const baseList = localSavedCustomers ?? tenant.savedCustomers ?? [];
      const optimisticSaved = [
        normalized,
        ...baseList.filter(
          (c) => c.name.trim().toLowerCase() !== trimmedName.toLowerCase()
        ),
      ].slice(0, 100);
      setLocalSavedCustomers(optimisticSaved);

      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (supabase) {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (session?.access_token) {
            headers.Authorization = `Bearer ${session.access_token}`;
          }
        }

        const res = await fetch('/api/pos/customers', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            restaurantId: tenant.id,
            customer: normalized,
          }),
        });
        const payload = (await res.json().catch(() => ({}))) as {
          error?: string;
          savedCustomers?: PosCustomer[];
        };
        if (!res.ok) {
          setLocalSavedCustomers(baseList);
          triggerToast(
            'Customer Save Failed',
            payload.error || 'Unable to save customer to directory.',
            'error'
          );
          return;
        }
        if (Array.isArray(payload.savedCustomers)) {
          setLocalSavedCustomers(payload.savedCustomers);
        }
      } catch (err) {
        setLocalSavedCustomers(baseList);
        triggerToast(
          'Customer Save Failed',
          err instanceof Error ? err.message : 'Network error saving customer.',
          'error'
        );
        return;
      }
    }

    // If an order is already open for this table, update it in state & Supabase.
    // Otherwise update the local unsubmitted draft order without touching Supabase.
    if (tableOrders.length === 0 && draftOrder) {
      setDraftOrder((prev) =>
        prev
          ? {
              ...prev,
              customerName: normalized.name,
              customerPhone: normalized.phone,
              deliveryAddress: normalized.address,
            }
          : prev
      );
    } else if (tableOrders.length > 0) {
      const targetOrder = tableOrders[0];
      const prevOrders = orders;
      setOrders((prev) =>
        prev.map((o) =>
          o.id === targetOrder.id
            ? {
                ...o,
                customerName: normalized.name,
                customerPhone: normalized.phone,
                deliveryAddress: normalized.address,
              }
            : o
        )
      );

      if (supabase && isUuid(tenant.id) && isUuid(targetOrder.dbId)) {
        const { error: custErr } = await supabase
          .from('orders')
          .update({
            customer_name: normalized.name,
            customer_phone: normalized.phone || null,
            delivery_address: normalized.address || null,
            updated_at: new Date().toISOString(),
          })
          .eq('restaurant_id', tenant.id)
          .eq('id', targetOrder.dbId);

        if (custErr) {
          setOrders(prevOrders);
          triggerToast('Customer Save Failed', custErr.message, 'error');
          return;
        }
      }
    }

    triggerToast('Customer Selected', `${normalized.name} attached to order.`);
  };

  const handleClearCustomer = () => {
    setSelectedCustomer(null);
    setGuestPhone('');
  };

  const handleOrderTypeChange = (nextType: PosOrderType) => {
    setOrderType(nextType);
    // Keep table unassigned unless cashier explicitly selects one via the Table picker/tab.
    let nextTable = posSelectedTable;
    if (nextType === 'Takeaway' || nextType === 'Delivery') {
      nextTable = '';
      setPosSelectedTable('');
    } else if (
      posSelectedTable.toLowerCase().includes('takeaway') ||
      posSelectedTable.toLowerCase().includes('delivery')
    ) {
      nextTable = '';
      setPosSelectedTable('');
    }
    setDraftOrder((prev) =>
      prev ? { ...prev, orderType: nextType, table: nextTable } : prev
    );
  };

  const hasOptions = (item: MenuItem) =>
    (featureFlags.enable_portions && (item.portions?.length ?? 0) > 0) ||
    (featureFlags.enable_addons && (item.addons?.length ?? 0) > 0);

  const addToBill = async (item: MenuItem, options: AddToCartOptions = {}) => {
    if (!item.available) return;
    const line = buildOrderLine(item, options);
    const unitPrice = getItemPrice(line);
    const lineWithNative: OrderItem = { ...line, price: unitPrice };
    const prevOrders = orders;

    if (tableOrders.length > 0) {
      const targetOrder = tableOrders[0];
      const nextItems = mergeOrderLine(targetOrder.items, lineWithNative);
      setOrders((prev) =>
        prev.map((o) => (o.id === targetOrder.id ? { ...o, items: nextItems } : o))
      );
      triggerToast(
        posSelectedTable ? `Added to ${posSelectedTable}` : 'Added to Order',
        `${line.qty}x ${item.name} added to open bill.`
      );

      if (supabase && isUuid(tenant.id) && isUuid(targetOrder.dbId)) {
        const { error: itemErr } = await supabase.from('order_items').insert({
          order_id: targetOrder.dbId,
          restaurant_id: tenant.id,
          menu_item_id: isUuid(item.id) ? item.id : null,
          item_name: line.name,
          selected_portion: line.selectedPortion || null,
          selected_addons: (line.selectedAddons || []).map((label) => ({ label })),
          quantity: line.qty,
          unit_price: unitPrice,
          currency: tenant.currency,
          line_total: unitPrice * line.qty,
        });
        if (itemErr) {
          setOrders(prevOrders);
          triggerToast('POS Save Failed', itemErr.message, 'error');
        }
      }
    } else if (draftOrder) {
      // Editing an unsubmitted local draft — never emit a Supabase /kitchen row yet.
      setIsFreshCart(false);
      const nextItems = mergeOrderLine(draftOrder.items, lineWithNative);
      setDraftOrder((prev) => (prev ? { ...prev, items: nextItems } : prev));
      triggerToast(
        posSelectedTable ? `Added to ${posSelectedTable}` : 'Added to Cart',
        `${line.qty}x ${item.name} added to local cart.`
      );
    } else {
      // Keep new POS carts strictly local until the cashier explicitly clicks
      // "Place Order (Unpaid)" or "Collect & Place".
      setIsFreshCart(false);
      const effectiveOrderType: Order['orderType'] =
        orderType === 'Takeaway' || posSelectedTable === 'Takeaway'
          ? 'Takeaway'
          : orderType === 'Delivery'
          ? 'Delivery'
          : 'Dine-In';
      const resolvedCustomerName = selectedCustomer?.name?.trim() || 'POS Counter Guest';
      const resolvedCustomerPhone = selectedCustomer?.phone?.trim() || undefined;
      const resolvedCustomerAddress = selectedCustomer?.address?.trim() || undefined;
      const resolvedNotes = withOrderWaiter('Created from Counter POS', waiterName);
      const tempOrderId = nextOrderId(orders, minOrderFloor);
      const newDraft: Order = {
        id: tempOrderId,
        table: posSelectedTable,
        orderType: effectiveOrderType,
        customerName: resolvedCustomerName,
        customerPhone: resolvedCustomerPhone,
        deliveryAddress: resolvedCustomerAddress,
        status: 'pending',
        createdAtMinutesAgo: 0,
        createdAt: Date.now(),
        notes: resolvedNotes,
        items: [lineWithNative],
      };

      setSelectedOrderId(null);
      setDraftOrder(newDraft);
      triggerToast(
        `Draft Order ${tempOrderId}`,
        posSelectedTable
          ? `Added to ${posSelectedTable} — submit when ready for Kitchen.`
          : `Added to ${effectiveOrderType} cart — submit when ready for Kitchen.`
      );
    }
  };

  /**
   * Persists a local draft order (and all of its items) into Supabase `orders`
   * and `order_items` ONLY when the cashier explicitly submits or collects payment.
   */
  const persistDraftOrderToDb = async (
    draft: Order
  ): Promise<{ ok: true; order: Order } | { ok: false; error: string }> => {
    const nowDate = new Date();
    const resolvedCustomerName =
      selectedCustomer?.name?.trim() || draft.customerName || 'POS Counter Guest';
    const resolvedCustomerPhone =
      selectedCustomer?.phone?.trim() || draft.customerPhone || undefined;
    const resolvedCustomerAddress =
      selectedCustomer?.address?.trim() || draft.deliveryAddress || undefined;
    const updatedNotes = withOrderWaiter(draft.notes, waiterName);
    const draftSummary = calculatePosBillSummary(
      draft,
      discountPercent,
      applyTax,
      tenant.taxRate,
      getItemPrice,
      applyService ? tenant.serviceChargeRate : 0
    );

    if (!supabase || !isUuid(tenant.id)) {
      const persistedLocal: Order = {
        ...draft,
        customerName: resolvedCustomerName,
        customerPhone: resolvedCustomerPhone,
        deliveryAddress: resolvedCustomerAddress,
        notes: updatedNotes,
      };
      const finalNum = extractOrderCodeNumber(persistedLocal.id);
      if (finalNum > minOrderFloor) setMinOrderFloor(finalNum);
      setOrders((prev) => [persistedLocal, ...prev]);
      return { ok: true, order: persistedLocal };
    }

    // Fetch latest order_code values from DB right before inserting
    // so concurrent cashiers and stale local state never collide.
    let candidateCode = nextOrderId(orders, minOrderFloor);
    const { data: latestCodes } = await supabase
      .from('orders')
      .select('order_code')
      .eq('restaurant_id', tenant.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (Array.isArray(latestCodes) && latestCodes.length > 0) {
      const dbCodes = latestCodes
        .map((r) => (r as { order_code?: string | null }).order_code || '')
        .filter(Boolean);
      candidateCode = nextOrderCodeFromList(
        [...dbCodes, ...orders.map((o) => o.id)],
        minOrderFloor
      );
    }

    const MAX_RETRIES = 3;
    let finalOrderCode = candidateCode;
    let dbOrderId: string | null = null;
    let lastErrorMessage = 'Unable to save order.';

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
      const { data: insertedOrder, error: orderErr } = await supabase
        .from('orders')
        .insert({
          restaurant_id: tenant.id,
          order_code: finalOrderCode,
          table_label: draft.table,
          order_type: draft.orderType,
          customer_name: resolvedCustomerName,
          customer_phone: resolvedCustomerPhone || null,
          delivery_address: resolvedCustomerAddress || null,
          status: 'pending',
          notes: updatedNotes,
          currency: tenant.currency,
          source: 'pos',
          discount_percent: discountPercent,
          discount_amount: draftSummary.discount,
          subtotal_amount: draftSummary.subtotal,
          service_charge_amount: draftSummary.serviceCharge,
          tax_amount: draftSummary.tax,
          tax_applied: applyTax,
          service_applied: applyService,
          total_amount: draftSummary.grandTotal,
        })
        .select('id')
        .single();

      if (!orderErr && insertedOrder) {
        dbOrderId = (insertedOrder as { id: string }).id;
        break;
      }

      lastErrorMessage = orderErr?.message || 'Unable to save order.';
      const isUniqueCollision =
        orderErr?.code === '23505' ||
        lastErrorMessage.includes('orders_restaurant_order_code_unique');

      if (isUniqueCollision && attempt < MAX_RETRIES) {
        finalOrderCode = incrementOrderCode(finalOrderCode);
        continue;
      }

      break;
    }

    if (!dbOrderId) {
      triggerToast('POS Order Failed', lastErrorMessage, 'error');
      return { ok: false, error: lastErrorMessage };
    }

    const itemRows = draft.items.map((line) => {
      const unitPrice = getItemPrice(line);
      return {
        order_id: dbOrderId!,
        restaurant_id: tenant.id,
        menu_item_id: isUuid(line.id) ? line.id : null,
        item_name: line.name,
        selected_portion: line.selectedPortion || null,
        selected_addons: (line.selectedAddons || []).map((label) => ({ label })),
        quantity: line.qty,
        unit_price: unitPrice,
        currency: tenant.currency,
        line_total: Math.round(unitPrice * line.qty),
      };
    });

    if (itemRows.length > 0) {
      const { error: itemErr } = await supabase.from('order_items').insert(itemRows);
      if (itemErr) {
        triggerToast('Order Item Error', itemErr.message, 'error');
      }
    }

    const finalNum = extractOrderCodeNumber(finalOrderCode);
    if (finalNum > minOrderFloor) {
      setMinOrderFloor(finalNum);
    }

    const persistedOrder: Order = {
      ...draft,
      id: finalOrderCode,
      dbId: dbOrderId,
      customerName: resolvedCustomerName,
      customerPhone: resolvedCustomerPhone,
      deliveryAddress: resolvedCustomerAddress,
      notes: updatedNotes,
      createdAt: nowDate.getTime(),
      createdAtMinutesAgo: 0,
    };

    setOrders((prev) => [persistedOrder, ...prev]);
    return { ok: true, order: persistedOrder };
  };

  const changeQty = async (lineKey: string, delta: number) => {
    // Local unsubmitted draft: mutate purely in local state with zero DB calls.
    if (tableOrders.length === 0 && draftOrder) {
      const updatedLine = draftOrder.items.find((i) => (i.lineKey ?? i.id) === lineKey);
      if (!updatedLine) return;
      const newQty = updatedLine.qty + delta;
      const remainingItems = draftOrder.items
        .map((i) => ((i.lineKey ?? i.id) === lineKey ? { ...i, qty: newQty } : i))
        .filter((i) => i.qty > 0);
      if (remainingItems.length === 0) {
        setDraftOrder(null);
        setIsFreshCart(true);
      } else {
        setDraftOrder({ ...draftOrder, items: remainingItems });
      }
      return;
    }

    const prevOrders = orders;
    const ids = new Set(tableOrders.map((o) => o.id));

    // Resolve affected order & line synchronously (never inside setOrders updater — React 18 batches lazily!)
    let affectedOrder: Order | null = null;
    let updatedLine: OrderItem | null = null;
    for (const o of orders) {
      if (!ids.has(o.id)) continue;
      const found = o.items.find((i) => (i.lineKey ?? i.id) === lineKey);
      if (found) {
        affectedOrder = o;
        updatedLine = found;
        break;
      }
    }

    if (!affectedOrder || !updatedLine) return;

    const newQty = updatedLine.qty + delta;
    const remainingItems = affectedOrder.items
      .map((i) =>
        (i.lineKey ?? i.id) === lineKey ? { ...i, qty: newQty } : i
      )
      .filter((i) => i.qty > 0);
    const updatedOrder: Order = { ...affectedOrder, items: remainingItems };

    // Optimistic UI update
    if (remainingItems.length === 0) {
      setOrders((prev) => prev.filter((o) => o.id !== affectedOrder!.id));
    } else {
      setOrders((prev) =>
        prev.map((o) => (o.id === affectedOrder!.id ? updatedOrder : o))
      );
    }

    // Persist to Supabase with exact recalculated totals
    if (supabase && isUuid(tenant.id) && isUuid(affectedOrder.dbId)) {
      const targetOrderId = affectedOrder.dbId;
      const unitPrice = getItemPrice(updatedLine);

      if (newQty <= 0) {
        let delQuery = supabase
          .from('order_items')
          .delete()
          .eq('order_id', targetOrderId)
          .eq('restaurant_id', tenant.id)
          .eq('item_name', updatedLine.name);
        if (updatedLine.selectedPortion) {
          delQuery = delQuery.eq('selected_portion', updatedLine.selectedPortion);
        }
        const { error: delErr } = await delQuery;
        if (delErr) {
          setOrders(prevOrders);
          triggerToast('Remove Item Failed', delErr.message, 'error');
          return;
        }
      } else {
        let updQuery = supabase
          .from('order_items')
          .update({ quantity: newQty, line_total: Math.round(unitPrice * newQty) })
          .eq('order_id', targetOrderId)
          .eq('restaurant_id', tenant.id)
          .eq('item_name', updatedLine.name);
        if (updatedLine.selectedPortion) {
          updQuery = updQuery.eq('selected_portion', updatedLine.selectedPortion);
        }
        const { error: updErr } = await updQuery;
        if (updErr) {
          setOrders(prevOrders);
          triggerToast('Update Failed', updErr.message, 'error');
          return;
        }
      }

      if (remainingItems.length === 0) {
        // Last item removed: delete empty order row so F5 never reloads a ghost order
        const { error: orderDelErr } = await supabase
          .from('orders')
          .delete()
          .eq('restaurant_id', tenant.id)
          .eq('id', targetOrderId);
        if (orderDelErr) {
          setOrders(prevOrders);
          triggerToast('Cleanup Failed', orderDelErr.message, 'error');
          return;
        }
        setIsFreshCart(true);
        triggerToast('Empty Order Removed', `Order #${affectedOrder.id} was cleared.`);
      } else {
        // Recalculate & persist orders totals
        const nextSummary = calculatePosBillSummary(
          updatedOrder,
          discountPercent,
          applyTax,
          tenant.taxRate,
          getItemPrice,
          applyService ? tenant.serviceChargeRate : 0
        );
        const { error: totErr } = await supabase
          .from('orders')
          .update({
            subtotal_amount: nextSummary.subtotal,
            discount_amount: nextSummary.discount,
            service_charge_amount: nextSummary.serviceCharge,
            tax_amount: nextSummary.tax,
            total_amount: nextSummary.grandTotal,
            updated_at: new Date().toISOString(),
          })
          .eq('restaurant_id', tenant.id)
          .eq('id', targetOrderId);
        if (totErr) {
          triggerToast('Totals Sync Warning', totErr.message, 'warning');
        }
      }
    }
  };

  const phoneDigits = normalizeWhatsAppNumber(guestPhone, tenant.currency);

  const whatsAppBillUrl = bill
    ? buildWhatsAppUrl(
        phoneDigits,
        getWhatsAppBillText(tenant, bill, summary, getItemPrice, formatMoney, {
          discountPercent,
        })
      )
    : '#';

  /**
   * Default fast action: Place / send order to kitchen with `status = 'pending'`
   * and `payment_status = 'unpaid'` (Pay Later). Never jumps to 'completed'.
   */
  const handlePlaceOrderUnpaid = async () => {
    if (!bill || bill.items.length === 0 || submittingOrderRef.current) return;
    submittingOrderRef.current = true;
    try {
      const nowDate = new Date();
      let placedOrder = bill;

      if (tableOrders.length === 0 && draftOrder && isLocalDraftOrder(bill)) {
        const res = await persistDraftOrderToDb(bill);
        if (!res.ok) return;
        placedOrder = res.order;
      } else if (supabase && isUuid(tenant.id)) {
        const dbOrderIds = tableOrders.map((o) => o.dbId).filter(isUuid);
        const updatedNotes = withOrderWaiter(bill.notes, waiterName);
        if (dbOrderIds.length > 0) {
          const { error: updErr } = await supabase
            .from('orders')
            .update({
              customer_name:
                selectedCustomer?.name?.trim() || bill.customerName || 'POS Counter Guest',
              customer_phone: selectedCustomer?.phone?.trim() || bill.customerPhone || null,
              delivery_address: selectedCustomer?.address?.trim() || bill.deliveryAddress || null,
              notes: updatedNotes,
              discount_percent: discountPercent,
              discount_amount: summary.discount,
              subtotal_amount: summary.subtotal,
              service_charge_amount: summary.serviceCharge,
              tax_amount: summary.tax,
              tax_applied: applyTax,
              service_applied: applyService,
              total_amount: summary.grandTotal,
              updated_at: nowDate.toISOString(),
            })
            .eq('restaurant_id', tenant.id)
            .in('id', dbOrderIds);

          if (updErr) {
            triggerToast('Save Order Failed', updErr.message, 'error');
            return;
          }
        }
        placedOrder = { ...bill, notes: updatedNotes };
      }

      const snapshot: SettledReceiptOrder = {
        ...placedOrder,
        ...summary,
        paymentMethod,
        paymentStatus: placedOrder.paymentStatus || 'unpaid',
        settledAt: nowDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        settledDate: nowDate.toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        discountPercent,
        taxApplied: applyTax,
        serviceApplied: applyService,
        isPreview: placedOrder.paymentStatus !== 'paid',
      };

      setReceipt(snapshot);
      setDraftOrder(null);
      setDiscountPercent(0);
      setIsFreshCart(true);
      setSelectedOrderId(null);
      triggerToast(
        `Order #${placedOrder.id} Placed (Unpaid)`,
        'Sent to Kitchen queue as New Order. Collect payment anytime.'
      );
    } finally {
      submittingOrderRef.current = false;
    }
  };

  /**
   * Collects payment (Pay Now or from Recent Orders) WITHOUT changing kitchen `status`.
   * The ticket remains in the Kitchen queue until the chef marks it complete.
   */
  const settle = async (
    overrideMethod?: PaymentMethod,
    splitShares?: Array<{ label: string; amount: number; method: PaymentMethod }>,
    paymentDetails?: PaymentCollectionResult,
    targetOrder?: Order
  ) => {
    const activeOrder = targetOrder ?? bill;
    if (!activeOrder) return;
    const isCurrentBill = !targetOrder || targetOrder.id === bill?.id;
    const targetSummary = isCurrentBill
      ? summary
      : calculatePosBillSummary(
          activeOrder,
          0,
          applyTax,
          tenant.taxRate,
          getItemPrice,
          applyService ? tenant.serviceChargeRate : 0
        );

    const methodToUse = paymentDetails?.method ?? overrideMethod ?? paymentMethod;
    const dbMethod = toDbOrderPaymentMethod(methodToUse);
    const amountReceived =
      paymentDetails?.amountReceived ??
      (methodToUse === 'Cash' ? targetSummary.grandTotal : targetSummary.grandTotal);
    const changeDue = paymentDetails?.changeDue ?? 0;
    const nowDate = new Date();

    setCollectingPayment(true);
    try {
      let persistedOrder = activeOrder;

      // If collecting payment on a local unsubmitted draft, insert it into Supabase first
      // so the Kitchen queue receives it only upon explicit "Collect & Place".
      if (isCurrentBill && tableOrders.length === 0 && draftOrder && isLocalDraftOrder(activeOrder)) {
        const res = await persistDraftOrderToDb(activeOrder);
        if (!res.ok) return;
        persistedOrder = res.order;
        setDraftOrder(null);
        setSelectedOrderId(persistedOrder.id);
      } else if (isCurrentBill && supabase && isUuid(tenant.id)) {
        // Save updated bill totals/customer info before marking paid (for active persisted POS bill)
        const dbOrderIds = tableOrders.map((o) => o.dbId).filter(isUuid);
        if (dbOrderIds.length > 0) {
          const { error: metaErr } = await supabase
            .from('orders')
            .update({
              customer_name:
                selectedCustomer?.name?.trim() || activeOrder.customerName || 'POS Counter Guest',
              customer_phone: selectedCustomer?.phone?.trim() || activeOrder.customerPhone || null,
              delivery_address:
                selectedCustomer?.address?.trim() || activeOrder.deliveryAddress || null,
              notes: withOrderWaiter(activeOrder.notes, waiterName),
              discount_percent: discountPercent,
              discount_amount: targetSummary.discount,
              subtotal_amount: targetSummary.subtotal,
              service_charge_amount: targetSummary.serviceCharge,
              tax_amount: targetSummary.tax,
              tax_applied: applyTax,
              service_applied: applyService,
              total_amount: targetSummary.grandTotal,
              updated_at: nowDate.toISOString(),
            })
            .eq('restaurant_id', tenant.id)
            .in('id', dbOrderIds);

          if (metaErr) {
            triggerToast('Order Update Failed', metaErr.message, 'error');
            return;
          }
        }
      }

      if (splitShares && splitShares.length > 0 && supabase && isUuid(tenant.id)) {
        const primaryDbId = persistedOrder.dbId;
        const payRes = await collectOrderPayment({
          orderId: persistedOrder.id,
          dbId: primaryDbId,
          method: 'Split',
          amount: targetSummary.grandTotal,
          amountReceived: targetSummary.grandTotal,
          changeDue: 0,
          recordedBy: staffUserId,
        });
        if (!payRes.ok) return;

        if (primaryDbId && isUuid(primaryDbId)) {
          const splitRows = splitShares.map((s) => ({
            restaurant_id: tenant.id,
            order_id: primaryDbId,
            payment_method: toDbOrderPaymentMethod(s.method),
            amount: s.amount,
            currency: tenant.currency,
            split_label: s.label,
            recorded_by: isUuid(staffUserId || '') ? staffUserId : null,
          }));
          const { error: splitErr } = await supabase.from('order_payments').insert(splitRows);
          if (splitErr) {
            triggerToast('Split Log Warning', splitErr.message, 'warning');
          }
        }
      } else {
        const payRes = await collectOrderPayment({
          orderId: persistedOrder.id,
          dbId: persistedOrder.dbId,
          method: methodToUse || dbMethod,
          amount: targetSummary.grandTotal,
          amountReceived,
          changeDue,
          recordedBy: staffUserId,
        });
        if (!payRes.ok) return;
      }

      const snapshot: SettledReceiptOrder = {
        ...persistedOrder,
        ...targetSummary,
        notes: isCurrentBill ? withOrderWaiter(persistedOrder.notes, waiterName) : persistedOrder.notes,
        paymentMethod: methodToUse,
        paymentStatus: 'paid',
        amountReceived,
        changeDue,
        settledAt: nowDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        settledDate: nowDate.toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        discountPercent: isCurrentBill ? discountPercent : 0,
        taxApplied: applyTax,
        serviceApplied: applyService,
        isPreview: false,
      };

      setReceipt(snapshot);
      if (isCurrentBill) {
        setDraftOrder(null);
        setDiscountPercent(0);
        setIsFreshCart(true);
        setSelectedOrderId(null);
      }
      setSplitOpen(false);
      setCollectTarget(null);

      triggerToast(
        `Payment Collected (${formatMoney(snapshot.grandTotal)})`,
        `Order #${snapshot.id} marked Paid — stays active in Kitchen queue.`
      );
    } finally {
      setCollectingPayment(false);
    }
  };

  const buildHeldSnapshot = (): HeldOrder | null => {
    if (!bill || bill.items.length === 0) return null;
    const customerLabel =
      selectedCustomer?.name?.trim() ||
      (bill.customerName &&
      !['pos counter guest', 'walk-in guest'].includes(bill.customerName.trim().toLowerCase())
        ? bill.customerName.trim()
        : '');
    const tableLabel = bill.table || posSelectedTable || 'Counter';
    const label = customerLabel ? `${customerLabel} (${tableLabel})` : tableLabel;
    return {
      id: `HOLD-${Date.now().toString(36).toUpperCase()}-${Math.random()
        .toString(36)
        .slice(2, 5)
        .toUpperCase()}`,
      orderId: bill.id,
      label,
      table: tableLabel,
      orderType,
      customerName: selectedCustomer?.name || bill.customerName || 'Walk-In Guest',
      customerPhone: selectedCustomer?.phone || bill.customerPhone || guestPhone || undefined,
      deliveryAddress: selectedCustomer?.address || bill.deliveryAddress || undefined,
      waiter: waiterName || 'Counter Staff',
      notes: withOrderWaiter(bill.notes, waiterName),
      items: bill.items.map((item) => ({
        ...item,
        selectedAddons: item.selectedAddons ? [...item.selectedAddons] : undefined,
      })),
      discountPercent,
      applyTax,
      applyService,
      paymentMethod,
      subtotal: summary.subtotal,
      total: summary.grandTotal,
      heldAt: Date.now(),
    };
  };

  const resetActiveCartState = () => {
    setDraftOrder(null);
    setIsFreshCart(true);
    setSelectedOrderId(null);
    setPosSelectedTable('');
    setDiscountPercent(0);
    setApplyTax(true);
    setApplyService(true);
    setGuestPhone('');
    setWaiterName('Counter Staff');
    setSelectedCustomer(null);
  };

  const handleHoldOrder = () => {
    const snapshot = buildHeldSnapshot();
    if (!snapshot) {
      triggerToast('Nothing to Hold', 'Add at least one item to hold an order.', 'warning');
      return;
    }

    const nextHeld = [snapshot, ...heldOrders];
    persistHeldOrders(nextHeld);
    // Immediately advance the displayed next order code floor
    const currentMax = Math.max(
      extractOrderCodeNumber(snapshot.orderId),
      extractOrderCodeNumber(nextOrderId(orders, minOrderFloor)) - 1
    );
    if (currentMax > minOrderFloor) {
      setMinOrderFloor(currentMax);
    }
    resetActiveCartState();
    triggerToast('Order Held', 'Order held — ready for next customer.');
  };

  const handleResumeHeldOrder = (held: HeldOrder) => {
    const remaining = heldOrders.filter((h) => h.id !== held.id);
    const currentSnapshot = buildHeldSnapshot();
    const nextHeld = currentSnapshot ? [currentSnapshot, ...remaining] : remaining;
    persistHeldOrders(nextHeld);

    // Always assign a fresh order_code when resuming — never reuse the stale held order_code.
    const freshOrderCode = nextOrderId(orders, minOrderFloor);
    const freshNum = extractOrderCodeNumber(freshOrderCode);
    if (freshNum > minOrderFloor) {
      setMinOrderFloor(freshNum);
    }

    const restoredTable = held.table && held.table !== 'Counter' ? held.table : '';
    const restoredOrder: Order = {
      id: freshOrderCode,
      table: restoredTable,
      orderType: held.orderType,
      customerName: held.customerName || 'Walk-In Guest',
      customerPhone: held.customerPhone,
      deliveryAddress: held.deliveryAddress,
      status: 'pending',
      createdAtMinutesAgo: 0,
      createdAt: Date.now(),
      notes: held.notes || '',
      items: held.items.map((item) => ({
        ...item,
        selectedAddons: item.selectedAddons ? [...item.selectedAddons] : undefined,
      })),
    };

    // Restore into local draftOrder (not Supabase / Kitchen) until explicit submit.
    setDraftOrder(restoredOrder);
    setSelectedOrderId(null);
    setPosSelectedTable(restoredOrder.table);
    setOrderType(held.orderType);
    setWaiterName(held.waiter || 'Counter Staff');
    setDiscountPercent(held.discountPercent);
    setApplyTax(held.applyTax);
    setApplyService(held.applyService);
    setPaymentMethod(held.paymentMethod);

    const isGenericCustomer =
      !held.customerName ||
      ['pos counter guest', 'walk-in guest'].includes(held.customerName.trim().toLowerCase());
    setSelectedCustomer(
      isGenericCustomer
        ? null
        : {
            name: held.customerName,
            phone: held.customerPhone,
            address: held.deliveryAddress,
          }
    );
    setGuestPhone(held.customerPhone || '');
    setIsFreshCart(false);
    setHeldModalOpen(false);

    triggerToast(
      'Order Resumed',
      currentSnapshot
        ? `Resumed ${held.label} (previous cart auto-held).`
        : `Resumed ${held.label} into active cart.`
    );
  };

  const handleDeleteHeldOrder = (heldId: string) => {
    const nextHeld = heldOrders.filter((h) => h.id !== heldId);
    persistHeldOrders(nextHeld);
    triggerToast('Held Order Removed', 'Parked order deleted from queue.', 'warning');
  };

  const handleTransferTable = (tbl: string) => {
    triggerToast(
      'Transfer Table — Phase 2',
      `Moving orders from ${tbl} will be wired in Phase 2 without altering schema.`,
      'warning'
    );
  };

  // Safe global keyboard shortcuts: F1 search, F2 hold, F9 charge, Escape close modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault();
        if (activeTab !== 'terminal') {
          handleTabChange('terminal');
          setTimeout(() => searchInputRef.current?.focus(), 60);
        } else {
          searchInputRef.current?.focus();
        }
      } else if (e.key === 'F2') {
        e.preventDefault();
        handleHoldOrder();
      } else if (e.key === 'Escape') {
        if (customizing) setCustomizing(null);
        else if (splitOpen) setSplitOpen(false);
        else if (receipt) setReceipt(null);
      } else if (e.key === 'F9') {
        if (bill && summary.grandTotal > 0 && !splitOpen && !receipt && !customizing) {
          e.preventDefault();
          void settle();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const receiptWhatsAppUrl = receipt
    ? buildWhatsAppUrl(
        phoneDigits,
        getWhatsAppBillText(tenant, receipt, receipt, getItemPrice, formatMoney, {
          discountPercent: receipt.discountPercent,
          paymentMethod: receipt.paymentMethod,
        })
      )
    : '#';

  const menuFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return menu.filter(
      (m) =>
        (category === 'All' || m.category === category) &&
        (q === '' ||
          m.name.toLowerCase().includes(q) ||
          (m.nameUrdu || '').toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q))
    );
  }, [menu, category, query]);

  const floor = useMemo(
    () =>
      tables.map((tbl) => {
        const open = orders.filter(
          (o) => o.table === tbl && o.status !== 'completed' && o.status !== 'cancelled'
        );
        const total = open.reduce(
          (sum, o) => sum + o.items.reduce((s, i) => s + getItemPrice(i) * i.qty, 0),
          0
        );
        const state: 'available' | 'cooking' | 'ready' = open.some(
          (o) => o.status === 'pending' || o.status === 'preparing'
        )
          ? 'cooking'
          : open.length > 0
          ? 'ready'
          : 'available';
        return { tbl, open, total, state };
      }),
    [tables, orders, getItemPrice]
  );

  const handleStartFreshOrder = () => {
    setDraftOrder(null);
    setIsFreshCart(true);
    setSelectedOrderId(null);
    setPosSelectedTable('');
    setDiscountPercent(0);
    setApplyTax(true);
    setApplyService(true);
    setGuestPhone('');
    setWaiterName('Counter Staff');
    setSelectedCustomer(null);
    triggerToast('New Blank Cart', 'Tap any dish to start a fresh order.');
  };

  const handleSelectTableSync = (tbl: string) => {
    setIsFreshCart(false);
    setSelectedOrderId(null);
    setPosSelectedTable(tbl);
    const nextOrderType: PosOrderType = tbl.toLowerCase().includes('takeaway')
      ? 'Takeaway'
      : tbl.toLowerCase().includes('delivery')
      ? 'Delivery'
      : tbl
      ? 'Dine-In'
      : orderType;
    if (tbl) setOrderType(nextOrderType);

    const hasActiveDbOrders = Boolean(
      tbl && orders.some((o) => o.table === tbl && o.status !== 'completed' && o.status !== 'cancelled')
    );
    if (hasActiveDbOrders) {
      setDraftOrder(null);
    } else if (draftOrder) {
      setDraftOrder((prev) =>
        prev ? { ...prev, table: tbl, orderType: nextOrderType } : prev
      );
    }
  };

  const handleChangeDishQty = (item: MenuItem, delta: number) => {
    if (!bill) {
      if (delta > 0) void addToBill(item);
      return;
    }
    const existingLine = bill.items.find((line) => line.id === item.id);
    if (existingLine) {
      void changeQty(existingLine.lineKey ?? existingLine.id, delta);
    } else if (delta > 0) {
      void addToBill(item);
    }
  };

  const handleCancelCurrentOrder = async () => {
    if (!bill) return;
    const targetOrder = bill;
    const targetId = targetOrder.id;
    const targetDbId = targetOrder.dbId;

    // Unsaved local draft order (not in DB yet): clear only this draft without touching other orders
    if (tableOrders.length === 0 && draftOrder) {
      setDraftOrder(null);
      setIsFreshCart(true);
      setDiscountPercent(0);
      triggerToast('Order Cancelled', `Order #${targetId} cancelled.`, 'warning');
      return;
    }

    if (!supabase || !isUuid(tenant.id) || !isUuid(targetDbId)) {
      setOrders((prev) => prev.filter((o) => o.id !== targetId));
      setIsFreshCart(true);
      setDiscountPercent(0);
      triggerToast('Order Cancelled', `Order #${targetId} cancelled.`, 'warning');
      return;
    }

    // Persisted DB order: audit-safe soft cancel (UPDATE status = 'cancelled') scoped by restaurant_id.
    // Cashiers have UPDATE permission via orders_tenant_staff_update RLS policy (not DELETE).
    const { data: updatedRows, error: cancelErr } = await supabase
      .from('orders')
      .update({
        status: 'cancelled',
        updated_at: new Date().toISOString(),
      })
      .eq('restaurant_id', tenant.id)
      .eq('id', targetDbId)
      .select('id, status');

    if (cancelErr || !updatedRows || updatedRows.length === 0) {
      triggerToast(
        'Cancel Failed',
        cancelErr?.message || `Unable to cancel Order #${targetId}. Check permissions and try again.`,
        'error'
      );
      return;
    }

    // Update only the single cancelled order so other orders on the same table stay visible in Recent Orders,
    // and /orders history continues to display it as Cancelled without requiring a refresh.
    setOrders((prev) =>
      prev.map((o) =>
        o.id === targetId || o.dbId === targetDbId
          ? { ...o, status: 'cancelled' }
          : o
      )
    );
    setIsFreshCart(true);
    setDiscountPercent(0);
    triggerToast('Order Cancelled', `Order #${targetId} cancelled.`, 'warning');
  };

  const handlePrintCurrentBill = () => {
    if (!bill) return;
    const nowDate = new Date();
    setReceipt({
      ...bill,
      ...summary,
      paymentMethod: (bill.paymentMethod as PaymentMethod) || paymentMethod,
      paymentStatus: bill.paymentStatus || 'unpaid',
      amountReceived: bill.amountReceived,
      changeDue: bill.changeDue,
      settledAt: nowDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      settledDate: nowDate.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      discountPercent,
      taxApplied: applyTax,
      serviceApplied: applyService,
      isPreview: bill.paymentStatus !== 'paid',
    });
  };

  if (menuLoading || ordersLoading) {
    return (
      <div className="p-4 sm:p-6">
        <SkeletonState variant="cards" count={6} />
      </div>
    );
  }

  if (menuError || ordersError) {
    return (
      <div className="p-4 sm:p-6">
        <ErrorState
          message={menuError || ordersError || 'Failed to load POS data.'}
          onRetry={() => {
            refetchMenu();
            refetchOrders();
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-[calc(100vh-4rem)] bg-[#F6F7F3] dark:bg-[#0D1512]">
      {activeTab === 'tables' ? (
        <div className="p-4 lg:p-5">
          <PosTablesView
            floor={floor}
            orders={orders}
            posSelectedTable={posSelectedTable}
            onSelectTable={setPosSelectedTable}
            onAddMoreItems={(tbl) => {
              setPosSelectedTable(tbl);
              handleTabChange('terminal');
            }}
            onCheckoutTable={(tbl) => {
              setPosSelectedTable(tbl);
              handleTabChange('terminal');
            }}
            onSplitBill={(tbl) => {
              setPosSelectedTable(tbl);
              setSplitOpen(true);
            }}
            onTransferTable={handleTransferTable}
            enableSplitBill={featureFlags.enable_split_bill}
            getItemPrice={getItemPrice}
            formatMoney={formatMoney}
          />
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row flex-1 min-h-[calc(100vh-4rem)]">
          {/* Column 1: Full-Height Vertical Categories Rail (starts right below navbar on lg+) */}
          <PosCategorySidebar
            allMenu={menu}
            categories={categories}
            categoryRecords={categoryRecords}
            category={category}
            onCategoryChange={setCategory}
          />

          {/* Column 2: Center Workspace (Recent Orders + Catalog Grid) */}
          <div className="flex-1 min-w-0 p-3.5 lg:p-4 space-y-3.5 bg-[#F1F3EE] dark:bg-[#0D1512]">
            <PosRecentOrdersStrip
              orders={orders}
              onSelectOrder={(order) => {
                setDraftOrder(null);
                setIsFreshCart(false);
                setSelectedOrderId(order.id);
                setPosSelectedTable(order.table || '');
                setOrderType(order.orderType);
              }}
              onCollectPayment={(order) => {
                const ordSummary = calculatePosBillSummary(
                  order,
                  0,
                  applyTax,
                  tenant.taxRate,
                  getItemPrice,
                  applyService ? tenant.serviceChargeRate : 0
                );
                setCollectTarget({
                  order,
                  total: ordSummary.grandTotal,
                  isCurrentBill: order.id === bill?.id,
                });
              }}
            />

            <PosCatalogGrid
              tenant={tenant}
              posSelectedTable={posSelectedTable}
              query={query}
              onQueryChange={setQuery}
              allMenu={menu}
              categories={categories}
              categoryRecords={categoryRecords}
              category={category}
              onCategoryChange={setCategory}
              menuFiltered={menuFiltered}
              itemQuantities={itemQuantities}
              isUrdu={isUrdu}
              hasOptions={hasOptions}
              getItemPrice={getItemPrice}
              formatMoney={formatMoney}
              onSelectDish={(item) =>
                hasOptions(item) ? setCustomizing(item) : void addToBill(item)
              }
              onChangeDishQty={handleChangeDishQty}
              hideDesktopSidebar
              onRefresh={() => {
                refetchMenu();
                refetchOrders();
              }}
            />
          </div>

          {/* Column 3: Right Sticky Cart Panel */}
          <PosActiveBillPanel
            tenant={tenant}
            orderType={orderType}
            onOrderTypeChange={handleOrderTypeChange}
            tables={availableTables}
            posSelectedTable={posSelectedTable}
            onSelectTable={handleSelectTableSync}
            tableOrders={tableOrders}
            bill={bill}
            draftOrderNumber={nextOrderId(orders, minOrderFloor)}
            allMenu={menu}
            summary={summary}
            discountPercent={discountPercent}
            onDiscountChange={setDiscountPercent}
            applyTax={applyTax}
            onToggleTax={() => setApplyTax((v) => !v)}
            applyService={applyService}
            onToggleService={() => setApplyService((v) => !v)}
            paymentMethod={paymentMethod}
            onPaymentMethodChange={setPaymentMethod}
            guestPhone={guestPhone}
            onGuestPhoneChange={setGuestPhone}
            waiterName={waiterName}
            onWaiterChange={(w) => void handleWaiterChange(w)}
            waiters={tenant.waiters || []}
            customerName={selectedCustomer?.name || ''}
            customerPhone={selectedCustomer?.phone}
            customerAddress={selectedCustomer?.address}
            customers={availableCustomers}
            onSelectCustomer={(customer, options) =>
              void handleSelectCustomer(customer, options)
            }
            onClearCustomer={handleClearCustomer}
            whatsAppBillUrl={whatsAppBillUrl}
            enableSplitBill={featureFlags.enable_split_bill}
            onOpenSplitBill={() => setSplitOpen(true)}
            onHoldOrder={handleHoldOrder}
            heldCount={heldOrders.length}
            onOpenHeldOrders={() => setHeldModalOpen(true)}
            onNewOrder={handleStartFreshOrder}
            onCancelOrder={() => void handleCancelCurrentOrder()}
            onVoidOrder={() => void handleCancelCurrentOrder()}
            onPrintBill={handlePrintCurrentBill}
            onOpenTransactions={() => router.push('/orders')}
            onChangeQty={(key, d) => void changeQty(key, d)}
            onRemoveLine={(key, qty) => void changeQty(key, -qty)}
            onSettle={() => void handlePlaceOrderUnpaid()}
            onCollectPayment={() => {
              if (!bill || summary.grandTotal <= 0) return;
              setCollectTarget({
                order: bill,
                total: summary.grandTotal,
                isCurrentBill: true,
              });
            }}
            getItemPrice={getItemPrice}
            formatMoney={formatMoney}
          />
        </div>
      )}

      {customizing && (
        <ItemCustomizerModal
          key={customizing.id}
          item={customizing}
          variant="pos"
          confirmLabel={posSelectedTable ? `Add to ${posSelectedTable}` : 'Add to Order'}
          onConfirm={(item, options) => void addToBill(item, options)}
          onClose={() => setCustomizing(null)}
        />
      )}

      {bill && (
        <SplitBillModal
          open={splitOpen}
          onClose={() => setSplitOpen(false)}
          tenant={tenant}
          bill={bill}
          summary={summary}
          discountPercent={discountPercent}
          applyTax={applyTax}
          applyService={applyService}
          getItemPrice={getItemPrice}
          formatMoney={formatMoney}
          onConfirmSplitSettlement={(shares) => {
            const summaryMethod = shares[0]?.method ?? paymentMethod;
            void settle(summaryMethod, shares);
          }}
        />
      )}

      <HeldOrdersModal
        open={heldModalOpen}
        heldOrders={heldOrders}
        formatMoney={formatMoney}
        onResume={handleResumeHeldOrder}
        onDelete={handleDeleteHeldOrder}
        onClose={() => setHeldModalOpen(false)}
      />

      {collectTarget && (
        <CollectPaymentModal
          open={Boolean(collectTarget)}
          orderCode={collectTarget.order.id}
          customerName={collectTarget.order.customerName || 'Walk-In Guest'}
          totalAmount={collectTarget.total}
          currency={tenant.currency}
          initialMethod={paymentMethod}
          submitting={collectingPayment}
          confirmLabel={
            collectTarget.isCurrentBill ? 'Confirm & Mark Paid' : 'Confirm Payment'
          }
          formatMoney={formatMoney}
          onClose={() => {
            if (!collectingPayment) setCollectTarget(null);
          }}
          onConfirm={(res) => {
            void settle(res.method, undefined, res, collectTarget.order);
          }}
        />
      )}

      <PosReceiptModal
        tenant={tenant}
        receipt={receipt}
        guestPhone={guestPhone}
        onGuestPhoneChange={setGuestPhone}
        receiptWhatsAppUrl={receiptWhatsAppUrl}
        getItemPrice={getItemPrice}
        formatMoney={formatMoney}
        onClose={() => setReceipt(null)}
        onDone={() => {
          setReceipt(null);
          setGuestPhone('');
        }}
      />
    </div>
  );
}
