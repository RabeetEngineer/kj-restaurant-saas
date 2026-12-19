'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useTenant } from '@/features/tenants';
import { useStaffSession } from '@/features/auth';
import { useMenu, ItemCustomizerModal } from '@/features/menu';
import type { MenuItem } from '@/features/menu';
import {
  useOrders,
  buildOrderLine,
  mergeOrderLine,
  nextOrderId,
  type AddToCartOptions,
  type Order,
  type OrderItem,
} from '@/features/orders';
import { supabase } from '@/shared/lib/supabase';
import { ErrorState, SkeletonState } from '@/shared/components/ui/states';
import type { PaymentMethod, SettledReceiptOrder } from './types';
import {
  buildWhatsAppUrl,
  calculatePosBillSummary,
  getWhatsAppBillText,
  normalizeWhatsAppNumber,
} from './utils';
import {
  PosTableSelector,
  PosCatalogGrid,
  PosActiveBillPanel,
  SplitBillModal,
  PosReceiptModal,
} from './components';

function isUuid(id?: string): id is string {
  return Boolean(id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id));
}

export function PosTerminal() {
  const { tenant, featureFlags, getItemPrice, formatMoney, triggerToast } = useTenant();
  const { staffUserId } = useStaffSession();
  const {
    menu,
    categories,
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
    posSelectedTable,
    setPosSelectedTable,
  } = useOrders();

  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [applyTax, setApplyTax] = useState<boolean>(true);
  const [applyService, setApplyService] = useState<boolean>(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [guestPhone, setGuestPhone] = useState<string>('');
  const [receipt, setReceipt] = useState<SettledReceiptOrder | null>(null);
  const [splitOpen, setSplitOpen] = useState<boolean>(false);
  const [customizing, setCustomizing] = useState<MenuItem | null>(null);
  const [category, setCategory] = useState<string>('All');
  const [query, setQuery] = useState<string>('');

  useEffect(() => {
    if (tables.length > 0 && !tables.includes(posSelectedTable)) {
      setPosSelectedTable(tables[0]);
    }
  }, [tables, posSelectedTable, setPosSelectedTable]);

  const tableOrders = useMemo(
    () => orders.filter((o) => o.table === posSelectedTable && o.status !== 'completed'),
    [orders, posSelectedTable]
  );

  const bill: Order | null = useMemo(() => {
    if (tableOrders.length === 0) return null;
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
  }, [tableOrders]);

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
      triggerToast(`Added to ${posSelectedTable}`, `${line.qty}x ${item.name} added to open bill.`);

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
    } else {
      const orderCode = nextOrderId(orders);
      const newOrder: Order = {
        id: orderCode,
        table: posSelectedTable,
        orderType: posSelectedTable === 'Takeaway' ? 'Takeaway' : 'Dine-In',
        customerName: 'POS Counter Guest',
        status: 'pending',
        createdAtMinutesAgo: 0,
        createdAt: Date.now(),
        notes: 'Created from Counter POS',
        items: [lineWithNative],
      };
      setOrders((prev) => [newOrder, ...prev]);
      triggerToast(`New POS Order ${orderCode}`, `Opened bill for ${posSelectedTable}.`);

      if (supabase && isUuid(tenant.id)) {
        const lineTotal = unitPrice * line.qty;
        const { data: insertedOrder, error: orderErr } = await supabase
          .from('orders')
          .insert({
            restaurant_id: tenant.id,
            order_code: orderCode,
            table_label: posSelectedTable,
            order_type: newOrder.orderType,
            customer_name: newOrder.customerName,
            status: 'pending',
            notes: newOrder.notes,
            currency: tenant.currency,
            source: 'pos',
            subtotal_amount: lineTotal,
            total_amount: lineTotal,
          })
          .select('id')
          .single();

        if (orderErr || !insertedOrder) {
          setOrders(prevOrders);
          triggerToast('POS Order Failed', orderErr?.message || 'Unable to save order.', 'error');
          return;
        }

        const dbOrderId = (insertedOrder as { id: string }).id;
        setOrders((prev) =>
          prev.map((o) => (o.id === orderCode ? { ...o, dbId: dbOrderId } : o))
        );

        const { error: itemErr } = await supabase.from('order_items').insert({
          order_id: dbOrderId,
          restaurant_id: tenant.id,
          menu_item_id: isUuid(item.id) ? item.id : null,
          item_name: line.name,
          selected_portion: line.selectedPortion || null,
          selected_addons: (line.selectedAddons || []).map((label) => ({ label })),
          quantity: line.qty,
          unit_price: unitPrice,
          currency: tenant.currency,
          line_total: lineTotal,
        });
        if (itemErr) {
          triggerToast('Order Item Error', itemErr.message, 'error');
        }
      }
    }
  };

  const changeQty = async (lineKey: string, delta: number) => {
    const prevOrders = orders;
    const ids = new Set(tableOrders.map((o) => o.id));
    let affectedOrder: Order | null = null;
    let updatedLine: OrderItem | null = null;
    let newQty = 0;

    setOrders((prev) => {
      let applied = false;
      return prev
        .map((o) => {
          if (applied || !ids.has(o.id)) return o;
          const idx = o.items.findIndex((i) => (i.lineKey ?? i.id) === lineKey);
          if (idx < 0) return o;
          applied = true;
          affectedOrder = o;
          updatedLine = o.items[idx];
          newQty = o.items[idx].qty + delta;
          return {
            ...o,
            items: o.items
              .map((i, n) => (n === idx ? { ...i, qty: i.qty + delta } : i))
              .filter((i) => i.qty > 0),
          };
        })
        .filter((o) => !(ids.has(o.id) && o.items.length === 0));
    });

    if (
      supabase &&
      isUuid(tenant.id) &&
      affectedOrder &&
      isUuid((affectedOrder as Order).dbId) &&
      updatedLine
    ) {
      const targetOrderId = (affectedOrder as Order).dbId!;
      const lineObj = updatedLine as OrderItem;
      const unitPrice = getItemPrice(lineObj);

      if (newQty <= 0) {
        const { error: delErr } = await supabase
          .from('order_items')
          .delete()
          .eq('order_id', targetOrderId)
          .eq('restaurant_id', tenant.id)
          .eq('item_name', lineObj.name);
        if (delErr) {
          setOrders(prevOrders);
          triggerToast('Update Failed', delErr.message, 'error');
        }
      } else {
        const { error: updErr } = await supabase
          .from('order_items')
          .update({ quantity: newQty, line_total: unitPrice * newQty })
          .eq('order_id', targetOrderId)
          .eq('restaurant_id', tenant.id)
          .eq('item_name', lineObj.name);
        if (updErr) {
          setOrders(prevOrders);
          triggerToast('Update Failed', updErr.message, 'error');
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

  const settle = async (
    overrideMethod?: PaymentMethod,
    splitShares?: Array<{ label: string; amount: number; method: PaymentMethod }>
  ) => {
    if (!bill) return;
    const prevOrders = orders;
    const methodToUse = overrideMethod ?? paymentMethod;
    const nowDate = new Date();
    const snapshot: SettledReceiptOrder = {
      ...bill,
      ...summary,
      paymentMethod: methodToUse,
      settledAt: nowDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      settledDate: nowDate.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      discountPercent,
      taxApplied: applyTax,
      serviceApplied: applyService,
    };

    const ids = new Set(tableOrders.map((o) => o.id));
    setOrders((prev) => prev.map((o) => (ids.has(o.id) ? { ...o, status: 'completed' } : o)));
    setReceipt(snapshot);
    setDiscountPercent(0);
    setSplitOpen(false);

    if (supabase && isUuid(tenant.id)) {
      const dbOrderIds = tableOrders.map((o) => o.dbId).filter(isUuid);
      if (dbOrderIds.length > 0) {
        const primaryDbId = dbOrderIds[0];
        const { error: updErr } = await supabase
          .from('orders')
          .update({
            status: 'completed',
            discount_percent: discountPercent,
            discount_amount: summary.discount,
            subtotal_amount: summary.subtotal,
            service_charge_amount: summary.serviceCharge,
            tax_amount: summary.tax,
            tax_applied: applyTax,
            service_applied: applyService,
            total_amount: summary.grandTotal,
            payment_method: splitShares ? 'Split' : methodToUse,
            settled_at: nowDate.toISOString(),
            settled_by: isUuid(staffUserId || '') ? staffUserId : null,
            updated_at: nowDate.toISOString(),
          })
          .eq('restaurant_id', tenant.id)
          .in('id', dbOrderIds);

        if (updErr) {
          setOrders(prevOrders);
          setReceipt(null);
          triggerToast('Settlement Failed', updErr.message, 'error');
          return;
        }

        const paymentRows =
          splitShares && splitShares.length > 0
            ? splitShares.map((s) => ({
                restaurant_id: tenant.id,
                order_id: primaryDbId,
                payment_method: s.method,
                amount: s.amount,
                currency: tenant.currency,
                split_label: s.label,
                recorded_by: isUuid(staffUserId || '') ? staffUserId : null,
              }))
            : [
                {
                  restaurant_id: tenant.id,
                  order_id: primaryDbId,
                  payment_method: methodToUse,
                  amount: summary.grandTotal,
                  currency: tenant.currency,
                  split_label: null as string | null,
                  recorded_by: isUuid(staffUserId || '') ? staffUserId : null,
                },
              ];

        const { error: payErr } = await supabase.from('order_payments').insert(paymentRows);
        if (payErr) {
          triggerToast('Payment Log Warning', payErr.message, 'warning');
        }
      }
    }

    triggerToast(
      `Bill Settled (${formatMoney(snapshot.grandTotal)})`,
      `${snapshot.table} is now Available.`
    );
  };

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
          m.category.toLowerCase().includes(q))
    );
  }, [menu, category, query]);

  const floor = useMemo(
    () =>
      tables.map((tbl) => {
        const open = orders.filter((o) => o.table === tbl && o.status !== 'completed');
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

  if (menuLoading || ordersLoading) {
    return <SkeletonState variant="cards" count={4} />;
  }

  if (menuError || ordersError) {
    return (
      <ErrorState
        message={menuError || ordersError || 'Failed to load POS data.'}
        onRetry={() => {
          refetchMenu();
          refetchOrders();
        }}
      />
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-5">
          <PosTableSelector
            tenant={tenant}
            floor={floor}
            posSelectedTable={posSelectedTable}
            onSelectTable={setPosSelectedTable}
            formatMoney={formatMoney}
          />
          <PosCatalogGrid
            tenant={tenant}
            posSelectedTable={posSelectedTable}
            query={query}
            onQueryChange={setQuery}
            categories={categories}
            category={category}
            onCategoryChange={setCategory}
            menuFiltered={menuFiltered}
            hasOptions={hasOptions}
            getItemPrice={getItemPrice}
            formatMoney={formatMoney}
            onSelectDish={(item) =>
              hasOptions(item) ? setCustomizing(item) : void addToBill(item)
            }
          />
        </div>

        <div className="lg:col-span-5">
          <PosActiveBillPanel
            tenant={tenant}
            posSelectedTable={posSelectedTable}
            tableOrders={tableOrders}
            bill={bill}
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
            whatsAppBillUrl={whatsAppBillUrl}
            enableSplitBill={featureFlags.enable_split_bill}
            onOpenSplitBill={() => setSplitOpen(true)}
            onChangeQty={(key, d) => void changeQty(key, d)}
            onSettle={() => void settle()}
            getItemPrice={getItemPrice}
            formatMoney={formatMoney}
          />
        </div>
      </div>

      {customizing && (
        <ItemCustomizerModal
          key={customizing.id}
          item={customizing}
          confirmLabel={`Add to ${posSelectedTable}`}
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
    </>
  );
}
