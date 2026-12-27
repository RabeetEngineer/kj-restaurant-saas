'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  Banknote,
  Bike,
  Bookmark,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  FileText,
  Info,
  LayoutGrid,
  List,
  Loader2,
  MessageCircle,
  MoreVertical,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  Users,
  UserX,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { useOrders } from './OrdersContext';
import type { Order, OrderStatus } from './types';
import {
  extractOrderRider,
  extractOrderWaiter,
  formatCleanOrderTypeLabel,
  formatOrderCode,
  getOrderGrandTotal,
  withOrderRider,
} from './utils';
import { useTenant } from '@/features/tenants';
import { useStaffSession } from '@/features/auth';
import { useMenu } from '@/features/menu';
import { supabase, type DbOrderPayment } from '@/shared/lib/supabase';
import { ModalPortal } from '@/shared/components/ui/ModalPortal';
import { ErrorState, SkeletonState } from '@/shared/components/ui/states';
import { CollectPaymentModal } from '@/features/pos-billing/components/CollectPaymentModal';
import {
  buildWhatsAppUrl,
  getWhatsAppBillText,
  normalizeWhatsAppNumber,
} from '@/features/pos-billing/utils';

type OrdersViewMode = 'orders' | 'customers' | 'invoices' | 'payments';
type PaymentMethodFilter = 'all' | 'Cash' | 'Card' | 'JazzCash / QR' | 'Other';
type InvoiceStatusFilter = 'all' | 'paid' | 'billed';

type FilterTab = 'all' | 'pending' | 'in_progress' | 'completed' | 'cancelled';
type DisplayStatus = 'Pending' | 'In Progress' | 'Completed' | 'Cancelled';
type DateRangePreset = 'Today' | 'Last 7 Days' | 'Last 30 Days' | 'All Time';

function mapOrderToDisplayStatus(
  status: OrderStatus,
  cancelledIds: Set<string>,
  orderId: string
): DisplayStatus {
  if (status === 'cancelled' || cancelledIds.has(orderId)) return 'Cancelled';
  if (status === 'pending') return 'Pending';
  if (status === 'preparing' || status === 'ready' || status === 'out_for_delivery') {
    return 'In Progress';
  }
  return 'Completed';
}

const ORDERS_PKT_TIME = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Karachi',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

function formatOrderTime(order: Order): string {
  if (order.createdAt !== undefined) {
    return ORDERS_PKT_TIME.format(new Date(order.createdAt));
  }
  return `${order.createdAtMinutesAgo ?? 0}m ago`;
}

function deriveTokenNo(order: Order, fallbackIdx: number): string {
  const digits = order.id.replace(/\D/g, '');
  if (digits.length >= 2) return digits.slice(-2);
  return String(fallbackIdx + 1).padStart(2, '0');
}

function formatOrderSubline(order: Order): string {
  return formatCleanOrderTypeLabel(order, { compact: false });
}

export function OrdersBoardView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawView = searchParams?.get('view');
  const activeView: OrdersViewMode =
    rawView === 'customers' || rawView === 'invoices' || rawView === 'payments'
      ? rawView
      : 'orders';

  const {
    orders,
    setOrders,
    isLoading,
    error,
    refetch,
    advanceOrderStatus,
    collectOrderPayment,
  } = useOrders();
  const { tenant, getItemPrice, formatMoney, triggerToast } = useTenant();
  const { role, staffUserId } = useStaffSession();
  const isSuperAdmin = role === 'super_admin';
  const { menu } = useMenu();
  const [collectTarget, setCollectTarget] = useState<{
    order: Order;
    total: number;
    markDeliveredOnPay?: boolean;
  } | null>(null);
  const [dispatchTarget, setDispatchTarget] = useState<Order | null>(null);
  const [riderInput, setRiderInput] = useState<string>('');
  const [collectingPayment, setCollectingPayment] = useState<boolean>(false);

  const urduMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const m of menu) {
      if (m.nameUrdu) map[m.id] = m.nameUrdu;
    }
    return map;
  }, [menu]);

  const imageMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const m of menu) {
      if (m.image) map[m.id] = m.image;
    }
    return map;
  }, [menu]);

  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<DateRangePreset>('All Time');
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [cancelledIds, setCancelledIds] = useState<Set<string>>(new Set());
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);

  useEffect(() => {
    if (!openMenuId && !dateMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-dropdown-root="true"]')) return;
      setOpenMenuId(null);
      setDateMenuOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenuId(null);
        setDateMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenuId, dateMenuOpen]);
  const [deletingOrder, setDeletingOrder] = useState(false);
  const [page, setPage] = useState(1);

  const handleConfirmPermanentDelete = async () => {
    if (!isSuperAdmin || !deleteTarget) return;
    if (!deleteTarget.dbId && !deleteTarget.id) {
      triggerToast('Delete Failed', 'Order is missing an identifier.', 'error');
      setDeleteTarget(null);
      return;
    }

    setDeletingOrder(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (supabase) {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (token) headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch('/api/admin/orders/delete', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          mode: 'single',
          orderId: deleteTarget.dbId,
          orderCode: deleteTarget.id,
          restaurantId: tenant.id,
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as { error?: string; deletedCount?: number };
      if (!res.ok) {
        triggerToast('Delete Failed', payload.error || 'Unable to permanently delete order.', 'error');
        return;
      }

      const code = deleteTarget.id;
      const deletedDbId = deleteTarget.dbId;
      setOrders((prev) =>
        prev.filter((o) => o.id !== code && (!deletedDbId || o.dbId !== deletedDbId))
      );
      setCancelledIds((prev) => {
        if (!prev.has(code)) return prev;
        const next = new Set(prev);
        next.delete(code);
        return next;
      });
      setDetailOrder((prev) => (prev && prev.id === code ? null : prev));
      setDeleteTarget(null);
      refetch();
      triggerToast('Order Deleted', `Order #${code} permanently deleted from database.`);
    } catch (err) {
      triggerToast(
        'Delete Failed',
        err instanceof Error ? err.message : 'Network error deleting order.',
        'error'
      );
    } finally {
      setDeletingOrder(false);
    }
  };

  // Dedicated state for ?view=payments and ?view=invoices
  const [payments, setPayments] = useState<DbOrderPayment[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentsError, setPaymentsError] = useState<string | null>(null);
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<PaymentMethodFilter>('all');
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<InvoiceStatusFilter>('all');
  const [waPromptOpen, setWaPromptOpen] = useState(false);
  const [waPhoneInput, setWaPhoneInput] = useState('');
  const [waCopied, setWaCopied] = useState(false);

  const closeDetailModal = () => {
    setDetailOrder(null);
    setWaPromptOpen(false);
    setWaPhoneInput('');
    setWaCopied(false);
  };

  const orderCodeByDbId = useMemo(() => {
    const map: Record<string, string> = {};
    for (const o of orders) {
      if (o.dbId) map[o.dbId] = o.id;
    }
    return map;
  }, [orders]);

  const loadPayments = useCallback(async () => {
    if (!supabase || !tenant?.id) {
      setPayments([]);
      setPaymentsLoading(false);
      return;
    }
    setPaymentsLoading(true);
    setPaymentsError(null);
    const { data, error: dbErr } = await supabase
      .from('order_payments')
      .select('id, restaurant_id, order_id, payment_method, amount, currency, split_label, recorded_by, created_at')
      .eq('restaurant_id', tenant.id)
      .order('created_at', { ascending: false });

    if (dbErr) {
      setPaymentsError(dbErr.message);
      setPaymentsLoading(false);
      return;
    }
    setPayments((data || []) as DbOrderPayment[]);
    setPaymentsLoading(false);
  }, [tenant?.id]);

  useEffect(() => {
    if (activeView === 'payments') {
      void loadPayments();
    }
  }, [activeView, loadPayments]);

  const pageSize = 6;

  const dateFilteredOrders = useMemo(() => {
    if (dateRange === 'All Time') return orders;
    const now = Date.now();
    const msMap: Record<Exclude<DateRangePreset, 'All Time'>, number> = {
      Today: 24 * 60 * 60 * 1000,
      'Last 7 Days': 7 * 24 * 60 * 60 * 1000,
      'Last 30 Days': 30 * 24 * 60 * 60 * 1000,
    };
    const cutoff = now - msMap[dateRange];
    return orders.filter((o) => !o.createdAt || o.createdAt >= cutoff);
  }, [orders, dateRange]);

  const counts = useMemo(() => {
    let pending = 0;
    let inProgress = 0;
    let completed = 0;
    let cancelled = 0;
    let outForDelivery = 0;
    let confirmed = 0;

    for (const o of dateFilteredOrders) {
      const ds = mapOrderToDisplayStatus(o.status, cancelledIds, o.id);
      if (ds === 'Cancelled') {
        cancelled += 1;
      } else if (ds === 'Pending') {
        pending += 1;
        confirmed += 1;
      } else if (ds === 'In Progress') {
        inProgress += 1;
        if (o.status === 'out_for_delivery') outForDelivery += 1;
      } else {
        completed += 1;
      }
    }

    return {
      all: dateFilteredOrders.length,
      confirmed,
      pending,
      inProgress,
      outForDelivery,
      completed,
      cancelled,
    };
  }, [dateFilteredOrders, cancelledIds]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dateFilteredOrders.filter((o) => {
      const ds = mapOrderToDisplayStatus(o.status, cancelledIds, o.id);
      if (filterTab === 'pending' && ds !== 'Pending') return false;
      if (filterTab === 'in_progress' && ds !== 'In Progress') return false;
      if (filterTab === 'completed' && ds !== 'Completed') return false;
      if (filterTab === 'cancelled' && ds !== 'Cancelled') return false;

      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        (o.customerName || '').toLowerCase().includes(q) ||
        (o.table || '').toLowerCase().includes(q) ||
        o.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [dateFilteredOrders, filterTab, searchQuery, cancelledIds]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedOrders = filteredOrders.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleStatusChange = async (order: Order, next: DisplayStatus) => {
    if (next === 'Cancelled') {
      if (supabase && tenant.id && order.dbId) {
        const { data: updatedRows, error: cancelErr } = await supabase
          .from('orders')
          .update({
            status: 'cancelled',
            updated_at: new Date().toISOString(),
          })
          .eq('restaurant_id', tenant.id)
          .eq('id', order.dbId)
          .select('id, status');

        if (cancelErr || !updatedRows || updatedRows.length === 0) {
          triggerToast(
            'Cancel Failed',
            cancelErr?.message || `Unable to cancel Order #${order.id}.`,
            'error'
          );
          return;
        }
      }

      setCancelledIds((prev) => {
        const copy = new Set(prev);
        copy.add(order.id);
        return copy;
      });
      refetch();
      triggerToast(`Order #${order.id} Cancelled`, 'Saved as cancelled and excluded from sales.', 'warning');
      return;
    }

    setCancelledIds((prev) => {
      if (!prev.has(order.id)) return prev;
      const copy = new Set(prev);
      copy.delete(order.id);
      return copy;
    });

    const mapped: OrderStatus =
      next === 'Pending'
        ? 'pending'
        : next === 'In Progress'
        ? 'preparing'
        : 'completed';
    advanceOrderStatus(order.id, mapped);
  };

  const kpiCards = [
    {
      label: 'Confirmed',
      value: counts.confirmed,
      bg: 'bg-[#FAF1E2]',
      color: 'text-[#C48A32]',
      icon: Bookmark,
    },
    {
      label: 'Pending',
      value: counts.pending,
      bg: 'bg-[#E6F1EB]',
      color: 'text-[#176B52]',
      icon: Clock,
    },
    {
      label: 'Processing',
      value: counts.inProgress,
      bg: 'bg-[#F5EFE4]',
      color: 'text-[#B38A4A]',
      icon: Loader2,
    },
    {
      label: 'On Delivery',
      value: counts.outForDelivery,
      bg: 'bg-[#EDF1EA]',
      color: 'text-[#103A2D]',
      icon: Bike,
    },
    {
      label: 'Delivered',
      value: counts.completed,
      bg: 'bg-[#E7F3EC]',
      color: 'text-[#26845B]',
      icon: CheckCircle2,
    },
    {
      label: 'Cancelled',
      value: counts.cancelled,
      bg: 'bg-[#F9EAEA]',
      color: 'text-[#C45454]',
      icon: UserX,
    },
  ];

  const filterPills: Array<{ id: FilterTab; label: string; count: number }> = [
    { id: 'all', label: 'All Orders', count: counts.all },
    { id: 'pending', label: 'Pending', count: counts.pending },
    { id: 'in_progress', label: 'In Progress', count: counts.inProgress },
    { id: 'completed', label: 'Completed', count: counts.completed },
    { id: 'cancelled', label: 'Cancelled', count: counts.cancelled },
  ];

  const customersList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        phone: string;
        orderCount: number;
        totalSpent: number;
        lastOrderAt: number;
        orderTypes: Set<string>;
      }
    >();

    for (const o of dateFilteredOrders) {
      const name = (o.customerName || 'Walk-In Guest').trim();
      const phone = (o.customerPhone || '').trim();
      const key = `${name.toLowerCase()}|${phone}`;
      const orderTotal = getOrderGrandTotal(
        o,
        getItemPrice,
        tenant.taxRate,
        tenant.serviceChargeRate
      );
      const createdAt = o.createdAt ?? 0;

      const existing = map.get(key);
      if (existing) {
        existing.orderCount += 1;
        existing.totalSpent += orderTotal;
        existing.lastOrderAt = Math.max(existing.lastOrderAt, createdAt);
        existing.orderTypes.add(o.orderType);
      } else {
        map.set(key, {
          key,
          name,
          phone,
          orderCount: 1,
          totalSpent: orderTotal,
          lastOrderAt: createdAt,
          orderTypes: new Set([o.orderType]),
        });
      }
    }

    const list = Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
    if (!q) return list;
    return list.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)
    );
  }, [dateFilteredOrders, getItemPrice, searchQuery]);

  const invoicesList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dateFilteredOrders
      .map((o) => {
        const displayStatus = mapOrderToDisplayStatus(o.status, cancelledIds, o.id);
        const total = getOrderGrandTotal(
          o,
          getItemPrice,
          tenant.taxRate,
          tenant.serviceChargeRate
        );
        return {
          order: o,
          isPaid: displayStatus === 'Completed',
          isCancelled: displayStatus === 'Cancelled',
          itemCount: o.items.reduce((sum, i) => sum + i.qty, 0),
          total,
        };
      })
      .filter((row) => {
        if (invoiceStatusFilter === 'paid' && !row.isPaid) return false;
        if (invoiceStatusFilter === 'billed' && row.isPaid) return false;
        if (!q) return true;
        return (
          row.order.id.toLowerCase().includes(q) ||
          (row.order.customerName || '').toLowerCase().includes(q) ||
          (row.order.table || '').toLowerCase().includes(q)
        );
      });
  }, [dateFilteredOrders, cancelledIds, getItemPrice, invoiceStatusFilter, searchQuery]);

  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return payments.filter((p) => {
      if (paymentMethodFilter !== 'all' && p.payment_method !== paymentMethodFilter) {
        return false;
      }
      if (!q) return true;
      const orderRef = (orderCodeByDbId[p.order_id] || p.order_id).toLowerCase();
      return (
        orderRef.includes(q) ||
        p.payment_method.toLowerCase().includes(q) ||
        (p.split_label || '').toLowerCase().includes(q)
      );
    });
  }, [payments, paymentMethodFilter, searchQuery, orderCodeByDbId]);

  if (isLoading) {
    return <SkeletonState variant="cards" count={6} />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  // --- Dedicated ?view=customers View ---
  if (activeView === 'customers') {
    const totalCustomers = customersList.length;
    const repeatCustomers = customersList.filter((c) => c.orderCount > 1).length;
    const totalRevenue = customersList.reduce((s, c) => s + c.totalSpent, 0);
    const totalOrderCount = customersList.reduce((s, c) => s + c.orderCount, 0);
    const avgOrderValue = totalOrderCount > 0 ? totalRevenue / totalOrderCount : 0;

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-[22px] font-bold text-[#202C26] dark:text-[#F2F5F0] tracking-[-0.01em]">
              Customers
            </h1>
            <button
              type="button"
              onClick={() => refetch()}
              title="Refresh customers"
              aria-label="Refresh customers"
              className="w-9 h-9 rounded-full border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#68736C] hover:text-[#176B52] hover:border-[#C5DDD1] flex items-center justify-center transition shadow-card"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
          <Link
            href="/orders"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] hover:border-[#C5DDD1] hover:text-[#176B52] transition shadow-card"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Back to Orders
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Customers', value: String(totalCustomers), icon: Users, bg: 'bg-[#E6F1EB]', color: 'text-[#176B52]' },
            { label: 'Repeat Customers', value: String(repeatCustomers), icon: CheckCircle2, bg: 'bg-[#E7F3EC]', color: 'text-[#26845B]' },
            { label: 'Total Spend', value: formatMoney(totalRevenue), icon: Wallet, bg: 'bg-[#FAF1E2]', color: 'text-[#C48A32]' },
            { label: 'Avg Order Value', value: formatMoney(avgOrderValue), icon: Banknote, bg: 'bg-[#EDF1EA]', color: 'text-[#103A2D]' },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="bg-white dark:bg-[#14201B] rounded-[14px] border border-[#E3E8DF] dark:border-[#25372E] p-4 flex items-center justify-between shadow-card"
              >
                <div>
                  <p className="text-xs font-medium text-[#68736C] dark:text-[#9AA89F]">{card.label}</p>
                  <p className="text-xl font-bold text-[#202C26] dark:text-[#F2F5F0] tabular-nums mt-1">{card.value}</p>
                </div>
                <div className={`w-10 h-10 rounded-[12px] ${card.bg} ${card.color} flex items-center justify-center shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-medium text-[#68736C] dark:text-[#9AA89F]">
            Aggregated from live orders for {tenant?.name || 'your restaurant'}.
          </p>
          <div className="relative">
            <Search className="w-4 h-4 text-[#A1AAA2] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customer or phone"
              aria-label="Search customers"
              className="w-56 h-9 pl-9 pr-3 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-sm text-[#202C26] dark:text-[#F2F5F0] placeholder:text-[#A1AAA2] focus:outline-none focus:ring-2 focus:ring-[#176B52]/25 focus:border-[#176B52]"
            />
          </div>
        </div>

        {customersList.length === 0 ? (
          <div className="bg-white dark:bg-[#14201B] rounded-[14px] border border-dashed border-[#D2DAD0] dark:border-[#25372E] p-12 flex flex-col items-center justify-center text-center shadow-card">
            <div className="w-12 h-12 rounded-[12px] bg-[#E6F1EB] text-[#176B52] flex items-center justify-center mb-3">
              <Users className="w-5 h-5" />
            </div>
            <h2 className="text-sm font-bold text-[#202C26] dark:text-[#F2F5F0]">No customer records yet</h2>
            <p className="text-xs text-[#68736C] dark:text-[#9AA89F] mt-1 max-w-sm">
              Customers appear here automatically as dine-in, takeaway, and delivery orders are placed.
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#14201B] rounded-[14px] border border-[#E3E8DF] dark:border-[#25372E] overflow-hidden shadow-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E3E8DF] dark:border-[#25372E] bg-[#F6F7F3] dark:bg-[#0D1512] text-[11px] font-semibold uppercase tracking-wider text-[#68736C]">
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Order Types</th>
                    <th className="px-4 py-3">Orders</th>
                    <th className="px-4 py-3">Last Order</th>
                    <th className="px-4 py-3 text-right">Total Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8DF] dark:divide-[#25372E] text-sm">
                  {customersList.map((c) => (
                    <tr key={c.key} className="hover:bg-[#F6F7F3]/70 dark:hover:bg-[#1B2A23]/40 transition">
                      <td className="px-4 py-3 font-semibold text-[#202C26] dark:text-[#F2F5F0]">{c.name}</td>
                      <td className="px-4 py-3 text-xs text-[#68736C] tabular-nums">{c.phone || '—'}</td>
                      <td className="px-4 py-3 text-xs text-[#68736C]">{Array.from(c.orderTypes).join(', ')}</td>
                      <td className="px-4 py-3 text-xs font-bold text-[#202C26] dark:text-[#F2F5F0] tabular-nums">{c.orderCount}</td>
                      <td className="px-4 py-3 text-xs text-[#68736C] tabular-nums">
                        {c.lastOrderAt ? new Date(c.lastOrderAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                      </td>
                      <td className="px-4 py-3 font-bold text-[#176B52] tabular-nums text-right">{formatMoney(c.totalSpent)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- Dedicated ?view=invoices View ---
  if (activeView === 'invoices') {
    const totalInvoices = dateFilteredOrders.length;
    const paidCount = dateFilteredOrders.filter(
      (o) => mapOrderToDisplayStatus(o.status, cancelledIds, o.id) === 'Completed'
    ).length;
    const billedCount = totalInvoices - paidCount;
    const totalBilled = dateFilteredOrders.reduce(
      (sum, o) =>
        sum + getOrderGrandTotal(o, getItemPrice, tenant.taxRate, tenant.serviceChargeRate),
      0
    );

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-[22px] font-bold text-[#202C26] dark:text-[#F2F5F0] tracking-[-0.01em]">
              Invoices
            </h1>
            <button
              type="button"
              onClick={() => refetch()}
              title="Refresh invoices"
              aria-label="Refresh invoices"
              className="w-9 h-9 rounded-full border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#68736C] hover:text-[#176B52] hover:border-[#C5DDD1] flex items-center justify-center transition shadow-card"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
          <Link
            href="/pos"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#176B52] hover:bg-[#125640] text-white text-sm font-semibold transition shadow-card"
          >
            <Plus className="w-4 h-4" />
            New Bill in POS
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Invoices', value: String(totalInvoices), icon: FileText, bg: 'bg-[#E6F1EB]', color: 'text-[#176B52]' },
            { label: 'Paid', value: String(paidCount), icon: CheckCircle2, bg: 'bg-[#E7F3EC]', color: 'text-[#26845B]' },
            { label: 'Pending / Billed', value: String(billedCount), icon: Clock, bg: 'bg-[#FAF1E2]', color: 'text-[#C48A32]' },
            { label: 'Total Billed', value: formatMoney(totalBilled), icon: Wallet, bg: 'bg-[#EDF1EA]', color: 'text-[#103A2D]' },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="bg-white dark:bg-[#14201B] rounded-[14px] border border-[#E3E8DF] dark:border-[#25372E] p-4 flex items-center justify-between shadow-card"
              >
                <div>
                  <p className="text-xs font-medium text-[#68736C] dark:text-[#9AA89F]">{card.label}</p>
                  <p className="text-xl font-bold text-[#202C26] dark:text-[#F2F5F0] tabular-nums mt-1">{card.value}</p>
                </div>
                <div className={`w-10 h-10 rounded-[12px] ${card.bg} ${card.color} flex items-center justify-center shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {([
              { id: 'all', label: `All (${totalInvoices})` },
              { id: 'paid', label: `Paid (${paidCount})` },
              { id: 'billed', label: `Billed (${billedCount})` },
            ] as const).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setInvoiceStatusFilter(pill.id)}
                className={`px-3.5 py-2 rounded-[10px] text-xs font-semibold border whitespace-nowrap transition tabular-nums ${
                  invoiceStatusFilter === pill.id
                    ? 'bg-[#176B52] text-white border-[#176B52] shadow-card'
                    : 'bg-white dark:bg-[#14201B] text-[#68736C] dark:text-[#9AA89F] border-[#E3E8DF] dark:border-[#25372E] hover:border-[#C5DDD1] hover:text-[#176B52]'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#A1AAA2] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search invoice #"
              aria-label="Search invoices"
              className="w-56 h-9 pl-9 pr-3 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-sm text-[#202C26] dark:text-[#F2F5F0] placeholder:text-[#A1AAA2] focus:outline-none focus:ring-2 focus:ring-[#176B52]/25 focus:border-[#176B52]"
            />
          </div>
        </div>

        {invoicesList.length === 0 ? (
          <div className="bg-white dark:bg-[#14201B] rounded-[14px] border border-dashed border-[#D2DAD0] dark:border-[#25372E] p-12 flex flex-col items-center justify-center text-center shadow-card">
            <div className="w-12 h-12 rounded-[12px] bg-[#E6F1EB] text-[#176B52] flex items-center justify-center mb-3">
              <FileText className="w-5 h-5" />
            </div>
            <h2 className="text-sm font-bold text-[#202C26] dark:text-[#F2F5F0]">No invoices found</h2>
            <p className="text-xs text-[#68736C] dark:text-[#9AA89F] mt-1">
              Create an order in POS to generate an invoice here.
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#14201B] rounded-[14px] border border-[#E3E8DF] dark:border-[#25372E] overflow-hidden shadow-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E3E8DF] dark:border-[#25372E] bg-[#F6F7F3] dark:bg-[#0D1512] text-[11px] font-semibold uppercase tracking-wider text-[#68736C]">
                    <th className="px-4 py-3">Invoice #</th>
                    <th className="px-4 py-3">Date / Time</th>
                    <th className="px-4 py-3">Customer / Table</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8DF] dark:divide-[#25372E] text-sm">
                  {invoicesList.map(({ order, isPaid, isCancelled, itemCount, total }) => (
                    <tr key={order.id} className="hover:bg-[#F6F7F3]/70 dark:hover:bg-[#1B2A23]/40 transition">
                      <td className="px-4 py-3 font-bold text-[#202C26] dark:text-[#F2F5F0] tabular-nums">
                        INV-{order.id}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#68736C] tabular-nums">
                        {order.createdAt
                          ? new Date(order.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                          : formatOrderTime(order)}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-semibold text-[#202C26] dark:text-[#F2F5F0]">{order.customerName || 'Walk-In Guest'}</p>
                        <p className="text-[#68736C]">{formatOrderSubline(order)}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#68736C] tabular-nums">{itemCount} items</td>
                      <td className="px-4 py-3 font-bold text-[#202C26] dark:text-[#F2F5F0] tabular-nums">{formatMoney(total)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            isCancelled
                              ? 'bg-[#F9EAEA] text-[#C45454]'
                              : isPaid
                              ? 'bg-[#E7F3EC] text-[#26845B]'
                              : 'bg-[#F5EFE4] text-[#B38A4A]'
                          }`}
                        >
                          {isCancelled ? 'Cancelled' : isPaid ? 'Paid' : 'Billed'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] hover:border-[#176B52] hover:text-[#176B52] transition"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Print
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- Dedicated ?view=payments View ---
  if (activeView === 'payments') {
    const totalCollected = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const cashTotal = payments
      .filter((p) => p.payment_method === 'Cash')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const digitalTotal = payments
      .filter((p) => p.payment_method !== 'Cash')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-[22px] font-bold text-[#202C26] dark:text-[#F2F5F0] tracking-[-0.01em]">
              Payments
            </h1>
            <button
              type="button"
              onClick={() => void loadPayments()}
              title="Refresh payments"
              aria-label="Refresh payments"
              className="w-9 h-9 rounded-full border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#68736C] hover:text-[#176B52] hover:border-[#C5DDD1] flex items-center justify-center transition shadow-card"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
          <Link
            href="/pos"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#176B52] hover:bg-[#125640] text-white text-sm font-semibold transition shadow-card"
          >
            <CreditCard className="w-4 h-4" />
            Open POS Billing
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Collected', value: formatMoney(totalCollected), icon: Wallet, bg: 'bg-[#E6F1EB]', color: 'text-[#176B52]' },
            { label: 'Transactions', value: String(payments.length), icon: CheckCircle2, bg: 'bg-[#E7F3EC]', color: 'text-[#26845B]' },
            { label: 'Cash Payments', value: formatMoney(cashTotal), icon: Banknote, bg: 'bg-[#FAF1E2]', color: 'text-[#C48A32]' },
            { label: 'Card / QR / Other', value: formatMoney(digitalTotal), icon: CreditCard, bg: 'bg-[#EDF1EA]', color: 'text-[#103A2D]' },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="bg-white dark:bg-[#14201B] rounded-[14px] border border-[#E3E8DF] dark:border-[#25372E] p-4 flex items-center justify-between shadow-card"
              >
                <div>
                  <p className="text-xs font-medium text-[#68736C] dark:text-[#9AA89F]">{card.label}</p>
                  <p className="text-xl font-bold text-[#202C26] dark:text-[#F2F5F0] tabular-nums mt-1">{card.value}</p>
                </div>
                <div className={`w-10 h-10 rounded-[12px] ${card.bg} ${card.color} flex items-center justify-center shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {(['all', 'Cash', 'Card', 'JazzCash / QR', 'Other'] as PaymentMethodFilter[]).map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => setPaymentMethodFilter(method)}
                className={`px-3.5 py-2 rounded-[10px] text-xs font-semibold border whitespace-nowrap transition ${
                  paymentMethodFilter === method
                    ? 'bg-[#176B52] text-white border-[#176B52] shadow-card'
                    : 'bg-white dark:bg-[#14201B] text-[#68736C] dark:text-[#9AA89F] border-[#E3E8DF] dark:border-[#25372E] hover:border-[#C5DDD1] hover:text-[#176B52]'
                }`}
              >
                {method === 'all' ? 'All Methods' : method}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#A1AAA2] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order or split"
              aria-label="Search payments"
              className="w-56 h-9 pl-9 pr-3 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-sm text-[#202C26] dark:text-[#F2F5F0] placeholder:text-[#A1AAA2] focus:outline-none focus:ring-2 focus:ring-[#176B52]/25 focus:border-[#176B52]"
            />
          </div>
        </div>

        {paymentsLoading ? (
          <SkeletonState variant="list" count={5} />
        ) : paymentsError ? (
          <ErrorState message={paymentsError} onRetry={() => void loadPayments()} />
        ) : filteredPayments.length === 0 ? (
          <div className="bg-white dark:bg-[#14201B] rounded-[14px] border border-dashed border-[#D2DAD0] dark:border-[#25372E] p-12 flex flex-col items-center justify-center text-center shadow-card">
            <div className="w-12 h-12 rounded-[12px] bg-[#E6F1EB] text-[#176B52] flex items-center justify-center mb-3">
              <Wallet className="w-5 h-5" />
            </div>
            <h2 className="text-sm font-bold text-[#202C26] dark:text-[#F2F5F0]">
              No payment transactions recorded yet
            </h2>
            <p className="text-xs text-[#68736C] dark:text-[#9AA89F] mt-1 max-w-sm">
              Settle an order in the POS Terminal (Cash, Card, or JazzCash / QR) to record transactions in <code className="font-mono">order_payments</code>.
            </p>
            <Link
              href="/pos"
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#176B52] hover:bg-[#125640] text-white text-xs font-semibold transition"
            >
              <CreditCard className="w-3.5 h-3.5" />
              Go to POS Terminal
            </Link>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#14201B] rounded-[14px] border border-[#E3E8DF] dark:border-[#25372E] overflow-hidden shadow-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E3E8DF] dark:border-[#25372E] bg-[#F6F7F3] dark:bg-[#0D1512] text-[11px] font-semibold uppercase tracking-wider text-[#68736C]">
                    <th className="px-4 py-3">Date / Time</th>
                    <th className="px-4 py-3">Order Ref</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Split Label</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8DF] dark:divide-[#25372E] text-sm">
                  {filteredPayments.map((p) => {
                    const orderRef = orderCodeByDbId[p.order_id] || p.order_id.slice(0, 8);
                    return (
                      <tr key={p.id} className="hover:bg-[#F6F7F3]/70 dark:hover:bg-[#1B2A23]/40 transition">
                        <td className="px-4 py-3 text-xs text-[#68736C] tabular-nums">
                          {new Date(p.created_at).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="px-4 py-3 font-bold text-[#202C26] dark:text-[#F2F5F0] tabular-nums">
                          #{orderRef}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E6F1EB] text-[#176B52]">
                            {p.payment_method}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#68736C]">
                          {p.split_label || 'Full Payment'}
                        </td>
                        <td className="px-4 py-3 font-bold text-[#202C26] dark:text-[#F2F5F0] tabular-nums text-right">
                          {formatMoney(Number(p.amount) || 0)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {/* 1. Compact Page Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h1 className="text-[18px] font-bold text-[#14231C] dark:text-[#F2F5F0] tracking-[-0.01em] leading-none">
            Orders
          </h1>
          <button
            type="button"
            onClick={() => refetch()}
            title="Refresh orders"
            aria-label="Refresh orders"
            className="w-8 h-8 rounded-full border border-[#DCE5DE] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#64736B] hover:text-[#0F6B4E] hover:border-[#9EC4B3] flex items-center justify-center transition shadow-card"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative" data-dropdown-root="true">
            <button
              type="button"
              onClick={() => setDateMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[9px] border border-[#DCE5DE] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-xs font-semibold text-[#14231C] dark:text-[#F2F5F0] hover:border-[#9EC4B3] transition shadow-card"
            >
              <Calendar className="w-3.5 h-3.5 text-[#64736B]" />
              <span>{dateRange}</span>
            </button>
            {dateMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-40 rounded-[12px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] shadow-dropdown py-1 z-30">
                {(['Today', 'Last 7 Days', 'Last 30 Days', 'All Time'] as DateRangePreset[]).map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setDateRange(preset);
                        setDateMenuOpen(false);
                        setPage(1);
                      }}
                      className={`w-full px-3 py-2 text-left text-xs font-medium transition ${
                        dateRange === preset
                          ? 'bg-[#E6F1EB] text-[#176B52] font-semibold'
                          : 'text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#EDF1EA] dark:hover:bg-[#1B2A23]'
                      }`}
                    >
                      {preset}
                    </button>
                  )
                )}
              </div>
            )}
          </div>

          <Link
            href="/pos"
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-[9px] bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-xs font-bold transition shadow-card"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add New</span>
          </Link>
        </div>
      </div>

      {/* 2. Slim Single-Line 6-KPI Chip Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          const pct = counts.all > 0 ? Math.round((card.value / counts.all) * 100) : 0;
          return (
            <div
              key={card.label}
              className="bg-white dark:bg-[#14201B] rounded-[11px] border border-[#DCE5DE] dark:border-[#25372E] px-2.5 py-1.5 flex items-center gap-2 shadow-[0_2px_6px_-4px_rgba(16,58,45,0.08)] hover:border-[#B8CEC0] transition"
            >
              <div
                className={`w-7 h-7 rounded-[8px] ${card.bg} ${card.color} flex items-center justify-center shrink-0`}
              >
                <Icon className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0 flex-1 flex items-baseline justify-between gap-1.5">
                <p className="text-[11px] font-medium text-[#64736B] dark:text-[#9AA89F] truncate">
                  {card.label}
                </p>
                <div className="flex items-baseline gap-1 shrink-0">
                  <span className="text-[15px] font-extrabold text-[#14231C] dark:text-[#F2F5F0] tabular-nums leading-none">
                    {card.value}
                  </span>
                  <span className={`text-[9.5px] font-bold tabular-nums ${card.color}`}>
                    {pct}%
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Compact Filter Bar Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {filterPills.map((pill) => {
            const active = filterTab === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setFilterTab(pill.id);
                  setPage(1);
                }}
                className={`h-8 px-3 rounded-full text-xs font-semibold border whitespace-nowrap inline-flex items-center gap-1.5 transition tabular-nums ${
                  active
                    ? 'bg-[#0F6B4E] text-white border-[#0F6B4E] shadow-[0_3px_10px_-3px_rgba(15,107,78,0.45)]'
                    : 'bg-white dark:bg-[#14201B] text-[#55665E] dark:text-[#9AA89F] border-[#DCE5DE] dark:border-[#25372E] hover:border-[#9EC4B3] hover:text-[#0F6B4E]'
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                    active ? 'bg-white/20 text-white' : 'bg-[#EFF3EF] dark:bg-[#1B2A23] text-[#55665E] dark:text-[#9AA89F]'
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              title="Grid view"
              className={`w-8 h-8 rounded-[8px] border flex items-center justify-center transition ${
                viewMode === 'grid'
                  ? 'bg-[#0F6B4E] text-white border-[#0F6B4E]'
                  : 'bg-white dark:bg-[#14201B] text-[#64736B] border-[#DCE5DE] dark:border-[#25372E] hover:text-[#0F6B4E]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              title="List view"
              className={`w-8 h-8 rounded-[8px] border flex items-center justify-center transition ${
                viewMode === 'list'
                  ? 'bg-[#0F6B4E] text-white border-[#0F6B4E]'
                  : 'bg-white dark:bg-[#14201B] text-[#64736B] border-[#DCE5DE] dark:border-[#25372E] hover:text-[#0F6B4E]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#A1AAA2] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search orders..."
              aria-label="Search orders"
              className="w-44 sm:w-52 h-8 pl-8 pr-3 rounded-full border border-[#DCE5DE] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-xs font-medium text-[#14231C] dark:text-[#F2F5F0] placeholder:text-[#9AA59E] focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/20 focus:border-[#0F6B4E]"
            />
          </div>
        </div>
      </div>

      {/* 4. Orders Content (Grid or List Table) */}
      {paginatedOrders.length === 0 ? (
        <div className="bg-white dark:bg-[#14201B] rounded-[14px] border border-dashed border-[#D2DAD0] dark:border-[#25372E] p-12 flex flex-col items-center justify-center text-center shadow-card">
          <div className="w-12 h-12 rounded-[12px] bg-[#E6F1EB] text-[#176B52] flex items-center justify-center mb-3">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <h2 className="text-sm font-bold text-[#202C26] dark:text-[#F2F5F0]">
            No orders found for {tenant?.name || 'Karobar Jadeed'}
          </h2>
          <p className="text-xs text-[#68736C] dark:text-[#9AA89F] mt-1 max-w-sm">
            {searchQuery || filterTab !== 'all'
              ? 'Try clearing your search or switching status filters.'
              : 'Create a new order from the POS terminal to see it appear here live.'}
          </p>
          <Link
            href="/pos"
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#176B52] hover:bg-[#125640] text-white text-xs font-semibold transition"
          >
            <Plus className="w-3.5 h-3.5" />
            New Order in POS
          </Link>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {paginatedOrders.map((order, idx) => {
            const displayStatus = mapOrderToDisplayStatus(order.status, cancelledIds, order.id);
            const isExpanded = Boolean(expandedCards[order.id]);
            const visibleItems = isExpanded ? order.items : order.items.slice(0, 4);
            const hiddenCount = Math.max(0, order.items.length - 4);
            const isPaid = order.paymentStatus === 'paid';
            const isCancelled = displayStatus === 'Cancelled';
            const isKitchenCompleted = displayStatus === 'Completed';
            const menuOpen = openMenuId === order.id;
            const orderTotal = getOrderGrandTotal(
              order,
              getItemPrice,
              tenant.taxRate,
              tenant.serviceChargeRate
            );

            const TypeIcon =
              order.orderType === 'Delivery'
                ? Bike
                : order.orderType === 'Takeaway'
                ? ShoppingBag
                : UtensilsCrossed;
            const typeTileCls =
              order.orderType === 'Delivery'
                ? 'bg-[#EAF2F4] border-[#C9DDE2] text-[#1E5B6B] dark:bg-[#17282D] dark:border-[#253E45] dark:text-[#7CC4D4]'
                : order.orderType === 'Takeaway'
                ? 'bg-[#FAF2E3] border-[#EAD3AC] text-[#A87122] dark:bg-[#292114] dark:border-[#493A21] dark:text-[#F0C878]'
                : 'bg-[#E6F1EB] border-[#C5DDD1] text-[#0F6B4E] dark:bg-[#172A23] dark:border-[#254437] dark:text-[#6EE7B7]';
            const accentBarCls = isCancelled
              ? 'bg-[#C45454]'
              : isKitchenCompleted && isPaid
              ? 'bg-[#26845B]'
              : displayStatus === 'In Progress'
              ? 'bg-[#C48A32]'
              : 'bg-[#0F6B4E]';

            return (
              <article
                key={order.id}
                className={`group relative bg-white dark:bg-[#14201B] rounded-[14px] border overflow-visible flex flex-col transition-all duration-200 shadow-[0_2px_10px_-4px_rgba(16,58,45,0.09)] hover:shadow-[0_10px_24px_-12px_rgba(15,107,78,0.2)] ${
                  isCancelled
                    ? 'border-[#ECCACA]/80 dark:border-[#4B2A2A] opacity-90'
                    : 'border-[#DCE5DE] dark:border-[#25372E] hover:border-[#A9C6B7]'
                }`}
              >
                <div className={`h-[3px] w-full rounded-t-[13px] ${accentBarCls}`} />

                <div className="p-3.5 flex flex-col flex-1">
                {/* Card Header — clean 3-line stacked layout (zero truncation) */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <div
                      className={`w-9 h-9 rounded-[10px] border flex items-center justify-center shrink-0 mt-0.5 ${typeTileCls}`}
                    >
                      <TypeIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      {/* Line 1: Order Code + Status Badge */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3
                          title={`#${order.id}`}
                          className="text-[14px] font-extrabold text-[#14231C] dark:text-[#F2F5F0] tabular-nums leading-tight whitespace-nowrap shrink-0"
                        >
                          #{formatOrderCode(order.id)}
                        </h3>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 whitespace-nowrap ${
                            isCancelled
                              ? 'bg-[#FBEAEA] text-[#B94848]'
                              : isKitchenCompleted
                              ? 'bg-[#E7F3EC] text-[#26845B]'
                              : order.status === 'out_for_delivery'
                              ? 'bg-[#EAF2F4] text-[#1E5B6B]'
                              : order.status === 'ready'
                              ? 'bg-[#FAF1E2] text-[#9A6619]'
                              : displayStatus === 'In Progress'
                              ? 'bg-[#FAF1E2] text-[#A87122]'
                              : 'bg-[#E6F1EB] text-[#0F6B4E]'
                          }`}
                        >
                          {order.status === 'out_for_delivery'
                            ? 'Out for Delivery'
                            : order.status === 'ready' && order.orderType === 'Delivery'
                            ? 'Ready for Dispatch'
                            : order.status === 'ready' && order.orderType === 'Takeaway'
                            ? 'Ready for Pickup'
                            : order.status === 'completed' && order.orderType === 'Delivery'
                            ? 'Delivered'
                            : displayStatus}
                        </span>
                      </div>

                      {/* Line 2: Customer Name + Full Phone Number */}
                      <p className="text-[12.5px] font-bold text-[#0E1F18] dark:text-[#F2F5F0] leading-snug break-words">
                        {order.customerName || 'Walk-in Guest'}
                        {order.customerPhone && (
                          <span className="font-medium text-[11.5px] text-[#42524A] dark:text-[#9AA89F] tabular-nums whitespace-nowrap">
                            {' '}· {order.customerPhone}
                          </span>
                        )}
                      </p>

                      {/* Line 3: Order Type (+ Delivery Address when applicable) */}
                      <p className="text-[11px] font-medium text-[#64736B] dark:text-[#9AA89F] leading-snug">
                        {formatOrderSubline(order)}
                        {extractOrderRider(order.notes)
                          ? ` · Rider: ${extractOrderRider(order.notes)}`
                          : ''}
                        {extractOrderWaiter(order.notes)
                          ? ` · ${extractOrderWaiter(order.notes)}`
                          : ''}
                      </p>
                      {order.orderType === 'Delivery' && order.deliveryAddress && (
                        <p className="text-[11px] text-[#42524A] dark:text-[#C5D1C9] leading-snug line-clamp-1">
                          {order.deliveryAddress}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="relative shrink-0" data-dropdown-root="true">
                    <button
                      type="button"
                      onClick={() => setOpenMenuId(menuOpen ? null : order.id)}
                      aria-label="Order actions"
                      className="w-7 h-7 rounded-full border border-[#DCE5DE] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#64736B] hover:text-[#14231C] hover:bg-[#EDF1EA] flex items-center justify-center transition"
                    >
                      <MoreVertical className="w-3.5 h-3.5" />
                    </button>

                    {menuOpen && (
                      <div className="absolute right-0 mt-1.5 w-44 rounded-[12px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] shadow-dropdown py-1 z-20">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            setDetailOrder(order);
                          }}
                          className="w-full px-3 py-2 text-left text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#EDF1EA] dark:hover:bg-[#1B2A23]"
                        >
                          View Details
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            handleStatusChange(order, 'In Progress');
                            router.push('/kitchen');
                          }}
                          className="w-full px-3 py-2 text-left text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#EDF1EA] dark:hover:bg-[#1B2A23]"
                        >
                          Send to Kitchen
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            window.print();
                          }}
                          className="w-full px-3 py-2 text-left text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#EDF1EA] dark:hover:bg-[#1B2A23]"
                        >
                          Print Receipt
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            handleStatusChange(order, 'Cancelled');
                          }}
                          className="w-full px-3 py-2 text-left text-xs font-medium text-[#C45454] hover:bg-[#F9EAEA]"
                        >
                          Cancel
                        </button>
                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              setDeleteTarget(order);
                            }}
                            className="w-full px-3 py-2 text-left text-xs font-semibold text-[#B94848] border-t border-[#E3E8DF] dark:border-[#25372E] hover:bg-[#F9EAEA] inline-flex items-center gap-1.5"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete Permanently
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Token & Time Row */}
                <div className="mt-2.5 pt-2.5 border-t border-[#E3E8DF] dark:border-[#25372E] flex items-center justify-between text-xs">
                  <span className="text-[#68736C] dark:text-[#9AA89F]">
                    Token No :{' '}
                    <strong className="font-bold text-[#202C26] dark:text-[#F2F5F0] tabular-nums">
                      {deriveTokenNo(order, idx)}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#68736C] dark:text-[#9AA89F] tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    {formatOrderTime(order)}
                  </span>
                </div>

                {/* Item Rows with Dish Thumbnails, Urdu Names, Qty & Line Total */}
                <div className="mt-2.5 space-y-2 flex-1">
                  {visibleItems.map((item, itemIdx) => {
                    const urduName = urduMap[item.id];
                    const thumb = imageMap[item.id];
                    const lineTotal = getItemPrice(item) * item.qty;
                    return (
                      <div
                        key={`${item.lineKey ?? item.id}-${itemIdx}`}
                        className="flex items-center gap-2 text-[12.5px]"
                      >
                        {thumb ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumb}
                            alt={item.name}
                            className="w-7 h-7 rounded-full object-cover border border-[#DCE5DE] dark:border-[#25372E] shrink-0"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-[#E6F1EB] dark:bg-[#1B2A23] text-[#0F6B4E] flex items-center justify-center shrink-0">
                            <UtensilsCrossed className="w-3 h-3" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0 min-w-0">
                            <span className="font-semibold text-[#14231C] dark:text-[#F2F5F0] leading-snug break-words">
                              {item.name}
                            </span>
                            {urduName && (
                              <span
                                dir="rtl"
                                className="font-urdu text-[13.5px] leading-[1.55] text-[#283C33] dark:text-[#DCE6DF] overflow-visible"
                              >
                                {urduName}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="text-[11px] font-bold text-[#64736B] dark:text-[#9AA89F] tabular-nums shrink-0">
                          ×{item.qty}
                        </span>
                        <span className="text-[11.5px] font-bold text-[#14231C] dark:text-[#F2F5F0] tabular-nums shrink-0 min-w-[58px] text-right">
                          {formatMoney(lineTotal)}
                        </span>
                      </div>
                    );
                  })}

                  {order.notes && order.notes.trim() !== '' && (
                    <div className="bg-[#F2F7F4] dark:bg-[#0D1512] border border-[#DCE9E2] dark:border-[#25372E] rounded-[9px] px-2.5 py-1.5 text-[11px] text-[#55665E] dark:text-[#9AA89F] flex items-start gap-1.5 mt-2">
                      <Info className="w-3.5 h-3.5 text-[#0F6B4E] shrink-0 mt-0.5" />
                      <span className="break-words line-clamp-2 leading-snug">
                        <strong className="text-[#14231C] dark:text-[#F2F5F0]">Notes:</strong>{' '}
                        {order.notes}
                      </span>
                    </div>
                  )}

                  {hiddenCount > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCards((prev) => ({ ...prev, [order.id]: !isExpanded }))
                      }
                      className="text-xs font-semibold text-[#176B52] hover:text-[#125640] hover:underline pt-1"
                    >
                      {isExpanded ? 'Show Less' : `+${hiddenCount} More Items`}
                    </button>
                  )}
                </div>

                {/* Card Footer — Clean 2-Row Zero-Overflow Layout */}
                {(() => {
                  const hasDispatchBtn =
                    order.status === 'ready' && order.orderType === 'Delivery';
                  const hasHandoverBtn =
                    order.status === 'ready' && order.orderType === 'Takeaway';
                  const hasDeliveredBtn = order.status === 'out_for_delivery';
                  const hasCollectBtn =
                    !isCancelled && !isPaid && order.status !== 'out_for_delivery';
                  const primaryActionsCount =
                    (hasDispatchBtn ? 1 : 0) +
                    (hasHandoverBtn ? 1 : 0) +
                    (hasDeliveredBtn ? 1 : 0) +
                    (hasCollectBtn ? 1 : 0);

                  return (
                    <div className="mt-3 pt-2.5 border-t border-[#EDF1EC] dark:border-[#25372E] space-y-2">
                      {/* Row 1: Payment badge + Bold Total on left, View Details > on right */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-bold shrink-0 ${
                              isCancelled
                                ? 'bg-[#FBEAEA] text-[#B94848]'
                                : isPaid
                                ? 'bg-[#E7F3EC] text-[#26845B]'
                                : 'bg-[#FAF1E2] text-[#A87122]'
                            }`}
                          >
                            {isCancelled ? 'Cancelled' : isPaid ? 'Paid' : 'Unpaid'}
                          </span>
                          <span className="text-[13px] font-extrabold text-[#14231C] dark:text-[#F2F5F0] tabular-nums whitespace-nowrap">
                            {formatMoney(orderTotal)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(order)}
                              title={`Permanently delete #${order.id}`}
                              aria-label={`Permanently delete order ${order.id}`}
                              className="w-7 h-7 rounded-[8px] border border-[#F0CDCD] dark:border-[#4B2A2A] bg-[#FBEAEA]/70 dark:bg-[#2B1717] hover:bg-[#FBEAEA] hover:border-[#C45454] text-[#B94848] dark:text-[#F29B9B] inline-flex items-center justify-center transition"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDetailOrder(order)}
                            className="h-7 px-2.5 rounded-[8px] border border-[#DCE5DE] dark:border-[#25372E] bg-[#F7FAF8] dark:bg-[#0D1512] hover:bg-[#E6F1EB] hover:border-[#9EC4B3] hover:text-[#0F6B4E] text-[11px] font-semibold text-[#14231C] dark:text-[#F2F5F0] inline-flex items-center gap-0.5 transition whitespace-nowrap"
                          >
                            <span>View Details</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {/* Row 2: Full-width compact action buttons (zero overflow) */}
                      {primaryActionsCount > 0 && (
                        <div
                          className={`grid gap-2 ${
                            primaryActionsCount >= 2 ? 'grid-cols-2' : 'grid-cols-1'
                          }`}
                        >
                          {hasDispatchBtn && (
                            <button
                              type="button"
                              onClick={() => {
                                setDispatchTarget(order);
                                setRiderInput(extractOrderRider(order.notes));
                              }}
                              className="w-full h-8 px-2.5 rounded-[9px] bg-[#1E5B6B] hover:bg-[#174854] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition"
                            >
                              <Bike className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">Send for Delivery</span>
                            </button>
                          )}
                          {hasHandoverBtn && (
                            <button
                              type="button"
                              onClick={() => advanceOrderStatus(order.id, 'completed')}
                              className="w-full h-8 px-2.5 rounded-[9px] bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">Handed Over</span>
                            </button>
                          )}
                          {hasDeliveredBtn && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!isPaid) {
                                  setCollectTarget({
                                    order,
                                    total: orderTotal,
                                    markDeliveredOnPay: true,
                                  });
                                } else {
                                  advanceOrderStatus(order.id, 'completed');
                                }
                              }}
                              className="w-full h-8 px-2.5 rounded-[9px] bg-[#26845B] hover:bg-[#1D6B49] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">Mark Delivered</span>
                            </button>
                          )}
                          {hasCollectBtn && (
                            <button
                              type="button"
                              onClick={() => setCollectTarget({ order, total: orderTotal })}
                              className="w-full h-8 px-2.5 rounded-[9px] bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition"
                            >
                              <Banknote className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">Collect Payment</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#14201B] rounded-[14px] border border-[#E3E8DF] dark:border-[#25372E] overflow-hidden shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E3E8DF] dark:border-[#25372E] bg-[#F6F7F3] dark:bg-[#0D1512] text-[11px] font-semibold uppercase tracking-wider text-[#68736C]">
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer / Table</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Billing</th>
                  <th className="px-4 py-3">Status</th>
                  {isSuperAdmin && <th className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8DF] dark:divide-[#25372E] text-sm">
                {paginatedOrders.map((order) => {
                  const displayStatus = mapOrderToDisplayStatus(order.status, cancelledIds, order.id);
                  const isPaid = order.paymentStatus === 'paid';
                  const isCancelled = displayStatus === 'Cancelled';
                  const orderTotal = getOrderGrandTotal(
                    order,
                    getItemPrice,
                    tenant.taxRate,
                    tenant.serviceChargeRate
                  );
                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-[#F6F7F3]/70 dark:hover:bg-[#1B2A23]/40 transition"
                    >
                      <td className="px-4 py-3 font-bold text-[#202C26] dark:text-[#F2F5F0] tabular-nums whitespace-nowrap">
                        <span title={`#${order.id}`}>#{formatOrderCode(order.id)}</span>
                        <p className="text-[11px] font-normal text-[#68736C]">
                          {formatOrderTime(order)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-bold text-[#0E1F18] dark:text-[#F2F5F0]">
                          {order.customerName || 'Walk-in Guest'}
                          {order.customerPhone && (
                            <span className="font-medium text-[#68736C] dark:text-[#9AA89F] tabular-nums">
                              {' '}· {order.customerPhone}
                            </span>
                          )}
                        </p>
                        <p className="text-[#68736C] dark:text-[#9AA89F]">
                          {formatOrderSubline(order)}
                          {extractOrderWaiter(order.notes)
                            ? ` • Waiter: ${extractOrderWaiter(order.notes)}`
                            : ''}
                        </p>
                        {order.orderType === 'Delivery' && order.deliveryAddress && (
                          <p className="text-[10.5px] text-[#68736C] dark:text-[#9AA89F] truncate max-w-[260px]">
                            {order.deliveryAddress}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#68736C] tabular-nums">
                        {order.items.reduce((s, i) => s + i.qty, 0)} items
                      </td>
                      <td className="px-4 py-3 font-bold text-[#202C26] dark:text-[#F2F5F0] tabular-nums">
                        {formatMoney(orderTotal)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              isCancelled
                                ? 'bg-[#FBEAEA] text-[#B94848]'
                                : isPaid
                                ? 'bg-[#E7F3EC] text-[#26845B]'
                                : 'bg-[#FAF1E2] text-[#A87122]'
                            }`}
                          >
                            {isCancelled ? 'Cancelled' : isPaid ? 'Paid' : 'Unpaid'}
                          </span>
                          {!isCancelled && !isPaid && (
                            <button
                              type="button"
                              onClick={() => setCollectTarget({ order, total: orderTotal })}
                              className="h-6 px-2 rounded-full bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-[10px] font-bold transition"
                            >
                              Collect
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Update status for order ${order.id}`}
                          value={displayStatus}
                          onChange={(e) =>
                            handleStatusChange(order, e.target.value as DisplayStatus)
                          }
                          className="h-8 px-2 rounded-[9px] border border-[#D2DAD0] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0]"
                        >
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>
                      {isSuperAdmin && (
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(order)}
                            title={`Permanently delete #${order.id}`}
                            aria-label={`Permanently delete order ${order.id}`}
                            className="w-8 h-8 rounded-[8px] border border-[#ECCACA] bg-white dark:bg-[#0D1512] text-[#B94848] hover:bg-[#F9EAEA] inline-flex items-center justify-center transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Pagination Row */}
      {filteredOrders.length > 0 && (
        <div className="flex items-center justify-center gap-1.5 pt-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-3 h-9 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:border-[#C5DDD1] hover:text-[#176B52] disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Prev
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => {
            const active = pNum === safePage;
            return (
              <button
                key={pNum}
                type="button"
                onClick={() => setPage(pNum)}
                className={`w-9 h-9 rounded-[9px] text-xs font-semibold tabular-nums border transition ${
                  active
                    ? 'bg-[#176B52] text-white border-[#176B52] shadow-card'
                    : 'bg-white dark:bg-[#14201B] text-[#202C26] dark:text-[#F2F5F0] border-[#E3E8DF] dark:border-[#25372E] hover:border-[#C5DDD1] hover:text-[#176B52]'
                }`}
              >
                {pNum}
              </button>
            );
          })}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-3 h-9 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:border-[#C5DDD1] hover:text-[#176B52] disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Order Details Modal (replaces /pos redirect) */}
      <ModalPortal
        open={Boolean(detailOrder)}
        onClose={closeDetailModal}
        ariaLabel={detailOrder ? `Order ${detailOrder.id} details` : 'Order details'}
        align="center"
      >
        {detailOrder && (() => {
          const detailStatus = mapOrderToDisplayStatus(
            detailOrder.status,
            cancelledIds,
            detailOrder.id
          );
          const detailSubtotal = Math.round(
            detailOrder.subtotalAmount && detailOrder.subtotalAmount > 0
              ? detailOrder.subtotalAmount
              : detailOrder.items.reduce((sum, i) => sum + getItemPrice(i) * i.qty, 0)
          );
          const detailDiscount = Math.round(detailOrder.discountAmount ?? 0);
          const detailService = Math.round(detailOrder.serviceChargeAmount ?? 0);
          const detailTax = Math.round(
            detailOrder.taxAmount !== undefined
              ? detailOrder.taxAmount
              : Math.round((Math.max(0, detailSubtotal - detailDiscount) * tenant.taxRate) / 100)
          );
          const detailTotal = getOrderGrandTotal(
            detailOrder,
            getItemPrice,
            tenant.taxRate,
            tenant.serviceChargeRate
          );
          const isPaid = detailOrder.paymentStatus === 'paid';
          const waiter = extractOrderWaiter(detailOrder.notes);
          const detailSummary = {
            subtotal: detailSubtotal,
            discount: detailDiscount,
            serviceCharge: detailService,
            tax: detailTax,
            grandTotal: detailTotal,
          };
          const encodedReceiptText = getWhatsAppBillText(
            tenant,
            detailOrder,
            detailSummary,
            getItemPrice,
            formatMoney,
            {
              paymentStatus: isPaid ? 'paid' : 'unpaid',
              paymentMethod: detailOrder.paymentMethod,
              amountReceived: detailOrder.amountReceived,
              changeDue: detailOrder.changeDue,
            }
          );
          const savedPhoneDigits = normalizeWhatsAppNumber(
            detailOrder.customerPhone || '',
            tenant.currency
          );
          const typedPhoneDigits = normalizeWhatsAppNumber(waPhoneInput, tenant.currency);

          const openWhatsApp = (digits: string) => {
            if (!digits) return;
            window.open(
              buildWhatsAppUrl(digits, encodedReceiptText),
              '_blank',
              'noopener,noreferrer'
            );
          };

          const handleWhatsAppClick = () => {
            if (savedPhoneDigits) {
              openWhatsApp(savedPhoneDigits);
            } else {
              setWaPromptOpen((open) => !open);
              setWaCopied(false);
            }
          };

          const handleCopyReceipt = async () => {
            try {
              await navigator.clipboard.writeText(decodeURIComponent(encodedReceiptText));
              setWaCopied(true);
              triggerToast('Receipt Copied', `Order #${detailOrder.id} copied to clipboard.`);
            } catch {
              triggerToast('Copy Failed', 'Unable to access clipboard.', 'error');
            }
          };

          return (
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[480px] bg-white dark:bg-[#14201B] rounded-[20px] border border-[#DCE5DE] dark:border-[#25372E] shadow-[0_24px_60px_-15px_rgba(16,58,45,0.32)] overflow-hidden flex flex-col max-h-[calc(100dvh-3rem)] my-auto"
            >
              <div className="px-5 py-4 bg-gradient-to-b from-[#F4F8F5] to-white dark:from-[#1A2922] dark:to-[#14201B] border-b border-[#E3EAE5] dark:border-[#25372E] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-[12px] bg-[#E6F1EB] border border-[#C5DDD1] text-[#0F6B4E] flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-bold text-[#14231C] dark:text-[#F2F5F0] tabular-nums truncate">
                      Order #{detailOrder.id}
                    </h3>
                    <p className="text-[11.5px] text-[#64736B] dark:text-[#9AA89F] tabular-nums truncate">
                      {formatOrderTime(detailOrder)} · {formatOrderSubline(detailOrder)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeDetailModal}
                  aria-label="Close order details"
                  className="w-8 h-8 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-white/80 dark:bg-[#0D1512] text-[#64736B] hover:text-[#14231C] flex items-center justify-center shrink-0 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="px-5 py-4 space-y-4 overflow-y-auto flex-1 min-h-0">
                <div className="grid grid-cols-2 gap-3 p-3 rounded-[12px] bg-[#F6F9F6] dark:bg-[#0D1512] border border-[#E3EAE5] dark:border-[#25372E] text-xs">
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#64736B]">
                      Customer
                    </p>
                    <p className="font-bold text-[#14231C] dark:text-[#F2F5F0] mt-0.5 truncate">
                      {detailOrder.customerName || 'Walk-in Guest'}
                    </p>
                    {detailOrder.customerPhone && (
                      <p className="text-[11px] text-[#64736B] tabular-nums">
                        {detailOrder.customerPhone}
                      </p>
                    )}
                    {detailOrder.orderType === 'Delivery' && detailOrder.deliveryAddress && (
                      <p className="text-[11px] text-[#42524A] dark:text-[#C5D1C9] mt-1 leading-snug">
                        <strong className="font-semibold">Address:</strong>{' '}
                        {detailOrder.deliveryAddress}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#64736B]">
                      Status
                    </p>
                    <div className="mt-1 flex flex-wrap items-center justify-end gap-1.5">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          detailStatus === 'Cancelled'
                            ? 'bg-[#FBEAEA] text-[#B94848]'
                            : detailStatus === 'Completed'
                            ? 'bg-[#E7F3EC] text-[#26845B]'
                            : detailOrder.status === 'out_for_delivery'
                            ? 'bg-[#EAF2F4] text-[#1E5B6B]'
                            : detailOrder.status === 'ready'
                            ? 'bg-[#FAF1E2] text-[#9A6619]'
                            : detailStatus === 'In Progress'
                            ? 'bg-[#FAF1E2] text-[#C48A32]'
                            : 'bg-[#E6F1EB] text-[#0F6B4E]'
                        }`}
                      >
                        {detailOrder.status === 'out_for_delivery'
                          ? 'Out for Delivery'
                          : detailOrder.status === 'ready' && detailOrder.orderType === 'Delivery'
                          ? 'Ready for Dispatch'
                          : detailOrder.status === 'ready' && detailOrder.orderType === 'Takeaway'
                          ? 'Ready for Pickup'
                          : detailOrder.status === 'completed' && detailOrder.orderType === 'Delivery'
                          ? 'Delivered'
                          : detailStatus}
                      </span>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          isPaid
                            ? 'bg-[#E7F3EC] text-[#1B6B46] border-[#BBDDC8] dark:bg-[#173025] dark:text-[#6EE7B7] dark:border-[#24523E]'
                            : 'bg-[#FAF1E2] text-[#9A6619] border-[#EAD3AC] dark:bg-[#2B2113] dark:text-[#F3C97F] dark:border-[#5C441E]'
                        }`}
                      >
                        {isPaid ? 'Paid' : 'Unpaid'}
                      </span>
                    </div>
                    {extractOrderRider(detailOrder.notes) && (
                      <p className="text-[11px] text-[#1E5B6B] font-semibold mt-0.5">
                        Rider: {extractOrderRider(detailOrder.notes)}
                      </p>
                    )}
                    {waiter && (
                      <p className="text-[11px] text-[#64736B] mt-0.5">Waiter: {waiter}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#64736B]">
                    Items ({detailOrder.items.reduce((s, i) => s + i.qty, 0)})
                  </p>
                  {detailOrder.items.length === 0 ? (
                    <p className="text-xs text-[#64736B] italic">No items attached.</p>
                  ) : (
                    <div className="divide-y divide-[#EDF1EC] dark:divide-[#25372E] border border-[#E3EAE5] dark:border-[#25372E] rounded-[12px] overflow-hidden">
                      {detailOrder.items.map((item, idx) => {
                        const unit = getItemPrice(item);
                        const urdu = urduMap[item.id];
                        return (
                          <div
                            key={`${item.lineKey ?? item.id}-${idx}`}
                            className="px-3 py-2.5 bg-white dark:bg-[#0D1512] flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-[#14231C] dark:text-[#F2F5F0] truncate">
                                {item.qty}× {item.name}
                              </p>
                              {urdu && (
                                <p
                                  dir="rtl"
                                  className="font-urdu text-[15px] leading-[1.6] text-[#1E3028] dark:text-[#DCE6DF] text-right"
                                >
                                  {urdu}
                                </p>
                              )}
                            </div>
                            <span className="font-bold text-[#0F6B4E] tabular-nums shrink-0">
                              {formatMoney(unit * item.qty)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {detailOrder.notes && (
                  <div className="rounded-[10px] bg-[#FAF6EE] dark:bg-[#1E1A12] border border-[#EAD3AC] px-3 py-2 text-xs text-[#7A541A] dark:text-[#E7C68E]">
                    <strong>Notes:</strong> {detailOrder.notes}
                  </div>
                )}

                <div className="pt-2 border-t border-[#E3EAE5] dark:border-[#25372E] space-y-2">
                  {(detailDiscount > 0 || detailService > 0 || detailTax > 0) && (
                    <div className="space-y-1 text-xs text-[#64736B] dark:text-[#9AA89F] tabular-nums">
                      <div className="flex items-center justify-between">
                        <span>Subtotal</span>
                        <span className="font-semibold text-[#14231C] dark:text-[#F2F5F0]">
                          {formatMoney(detailSubtotal)}
                        </span>
                      </div>
                      {detailDiscount > 0 && (
                        <div className="flex items-center justify-between text-[#B87D28]">
                          <span>
                            Discount
                            {detailOrder.discountPercent
                              ? ` (${detailOrder.discountPercent}%)`
                              : ''}
                          </span>
                          <span className="font-semibold">-{formatMoney(detailDiscount)}</span>
                        </div>
                      )}
                      {detailService > 0 && (
                        <div className="flex items-center justify-between">
                          <span>Service Charge</span>
                          <span className="font-semibold text-[#14231C] dark:text-[#F2F5F0]">
                            {formatMoney(detailService)}
                          </span>
                        </div>
                      )}
                      {detailTax > 0 && (
                        <div className="flex items-center justify-between">
                          <span>Tax ({tenant.taxRate}%)</span>
                          <span className="font-semibold text-[#14231C] dark:text-[#F2F5F0]">
                            {formatMoney(detailTax)}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#14231C] dark:text-[#F2F5F0]">
                      Total Amount
                    </span>
                    <span className="text-lg font-extrabold text-[#0F6B4E] tabular-nums">
                      {formatMoney(detailTotal)}
                    </span>
                  </div>

                  {isPaid && (
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[10px] bg-[#E7F3EC]/70 dark:bg-[#173025] border border-[#BBDDC8] dark:border-[#24523E] text-[11.5px] text-[#1B6B46] dark:text-[#A7F3D0] tabular-nums">
                      <span className="font-semibold">
                        Method:{' '}
                        <strong className="font-bold">
                          {detailOrder.paymentMethod || 'Recorded'}
                        </strong>
                      </span>
                      {detailOrder.amountReceived !== undefined &&
                        detailOrder.amountReceived > 0 && (
                          <span className="font-semibold">
                            Received:{' '}
                            <strong className="font-bold">
                              {formatMoney(detailOrder.amountReceived)}
                            </strong>
                          </span>
                        )}
                      {detailOrder.changeDue !== undefined &&
                        detailOrder.changeDue > 0 && (
                          <span className="font-semibold">
                            Change / Baqaya:{' '}
                            <strong className="font-bold">
                              {formatMoney(detailOrder.changeDue)}
                            </strong>
                          </span>
                        )}
                    </div>
                  )}
                </div>

                {waPromptOpen && !savedPhoneDigits && (
                  <div className="rounded-[12px] bg-[#F4F8F5] dark:bg-[#0D1512] border border-[#C5DDD1] dark:border-[#25372E] p-3 space-y-2.5">
                    <label
                      htmlFor="order-detail-wa-phone"
                      className="block text-[11.5px] font-bold text-[#14231C] dark:text-[#F2F5F0]"
                    >
                      Enter WhatsApp Number
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="order-detail-wa-phone"
                        type="tel"
                        value={waPhoneInput}
                        onChange={(e) => setWaPhoneInput(e.target.value)}
                        placeholder="03xx-xxxxxxx"
                        className="flex-1 min-w-0 h-9 px-3 rounded-[9px] border border-[#CFDAD2] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-xs font-medium text-[#14231C] dark:text-[#F2F5F0] placeholder:text-[#8E9B93] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F6B4E]/30 focus:border-[#0F6B4E]"
                      />
                      <button
                        type="button"
                        disabled={!typedPhoneDigits}
                        onClick={() => openWhatsApp(typedPhoneDigits)}
                        className="h-9 px-3 rounded-[9px] bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed transition shrink-0"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Send
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#64736B] dark:text-[#9AA89F]">
                      <span className="truncate tabular-nums">
                        {typedPhoneDigits
                          ? `Will open wa.me/${typedPhoneDigits}`
                          : 'Leading 03xx converts automatically to 923xx'}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopyReceipt()}
                        className="inline-flex items-center gap-1 font-semibold text-[#0F6B4E] hover:underline shrink-0"
                      >
                        <Copy className="w-3 h-3" />
                        {waCopied ? 'Copied!' : 'Copy Receipt'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="px-5 py-3.5 bg-[#F4F8F5]/70 dark:bg-[#0D1512] border-t border-[#E3EAE5] dark:border-[#25372E] flex flex-wrap items-center justify-end gap-2 shrink-0">
                {detailOrder.status === 'ready' && detailOrder.orderType === 'Delivery' && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = detailOrder;
                      closeDetailModal();
                      setDispatchTarget(target);
                      setRiderInput(extractOrderRider(target.notes));
                    }}
                    className="h-9 px-3.5 rounded-[10px] bg-[#1E5B6B] hover:bg-[#174854] text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    <Bike className="w-3.5 h-3.5" />
                    Send for Delivery
                  </button>
                )}
                {detailOrder.status === 'ready' && detailOrder.orderType === 'Takeaway' && (
                  <button
                    type="button"
                    onClick={() => {
                      advanceOrderStatus(detailOrder.id, 'completed');
                      closeDetailModal();
                    }}
                    className="h-9 px-3.5 rounded-[10px] bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Handed Over
                  </button>
                )}
                {detailOrder.status === 'out_for_delivery' && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = detailOrder;
                      closeDetailModal();
                      if (!isPaid) {
                        setCollectTarget({
                          order: target,
                          total: detailTotal,
                          markDeliveredOnPay: true,
                        });
                      } else {
                        advanceOrderStatus(target.id, 'completed');
                      }
                    }}
                    className="h-9 px-3.5 rounded-[10px] bg-[#26845B] hover:bg-[#1D6B49] text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Mark Delivered
                  </button>
                )}
                {detailStatus !== 'Cancelled' && !isPaid && detailOrder.status !== 'out_for_delivery' && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = detailOrder;
                      closeDetailModal();
                      setCollectTarget({ order: target, total: detailTotal });
                    }}
                    className="h-9 px-3.5 rounded-[10px] bg-[#0F6B4E] hover:bg-[#0B523B] text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    <Banknote className="w-3.5 h-3.5" />
                    Collect Payment
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="h-9 px-3.5 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-xs font-semibold text-[#14231C] dark:text-[#F2F5F0] inline-flex items-center gap-1.5 hover:bg-[#EDF1EA] transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
                <button
                  type="button"
                  onClick={handleWhatsAppClick}
                  className="h-9 px-3.5 rounded-[10px] border border-[#BBDDC8] dark:border-[#24523E] bg-[#E7F3EC] dark:bg-[#173025] text-xs font-bold text-[#1B6B46] dark:text-[#6EE7B7] inline-flex items-center gap-1.5 hover:bg-[#D6ECDF] transition"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </button>
                <button
                  type="button"
                  onClick={closeDetailModal}
                  className="h-9 px-4 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-white dark:bg-[#14201B] hover:bg-[#EDF1EA] text-[#14231C] dark:text-[#F2F5F0] text-xs font-bold transition"
                >
                  Close
                </button>
              </div>
            </div>
          );
        })()}
      </ModalPortal>

      {isSuperAdmin && (
        <ModalPortal
          open={Boolean(deleteTarget)}
          onClose={() => {
            if (!deletingOrder) setDeleteTarget(null);
          }}
          ariaLabel="Confirm Permanent Order Delete"
          align="center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-[#14201B] rounded-[20px] border border-[#DCE5DE] dark:border-[#25372E] shadow-[0_24px_60px_-15px_rgba(16,58,45,0.32)] overflow-hidden my-auto"
          >
            <div className="px-5 py-4 bg-gradient-to-b from-[#FBEAEA] to-white dark:from-[#2B1919] dark:to-[#14201B] border-b border-[#F0D3D3] dark:border-[#4B2A2A] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[12px] bg-[#F9EAEA] border border-[#ECCACA] text-[#B94848] flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-[15px] font-bold text-[#14231C] dark:text-[#F2F5F0]">
                    Delete Order Permanently
                  </h3>
                  <p className="text-[11.5px] text-[#64736B] dark:text-[#9AA89F]">
                    Super Admin action — cannot be undone
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={deletingOrder}
                onClick={() => setDeleteTarget(null)}
                aria-label="Close delete confirmation"
                className="w-8 h-8 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-white/80 dark:bg-[#0D1512] text-[#64736B] hover:text-[#14231C] flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-4 space-y-4">
              <p className="text-xs text-[#3D4E45] dark:text-[#C5D1C9] leading-relaxed">
                Permanently delete{' '}
                <strong className="font-bold text-[#14231C] dark:text-[#F2F5F0] tabular-nums">
                  #{deleteTarget?.id}
                </strong>{' '}
                from database? This cannot be undone.
              </p>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={deletingOrder}
                  onClick={() => setDeleteTarget(null)}
                  className="h-9 px-4 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-xs font-semibold text-[#14231C] dark:text-[#F2F5F0] hover:bg-[#EDF1EA] transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingOrder}
                  onClick={() => void handleConfirmPermanentDelete()}
                  className="h-9 px-4 rounded-[10px] bg-[#B94848] hover:bg-[#9B3B3B] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {deletingOrder ? 'Deleting…' : 'Delete Permanently'}
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
      <ModalPortal
        open={Boolean(dispatchTarget)}
        onClose={() => {
          setDispatchTarget(null);
          setRiderInput('');
        }}
        ariaLabel="Send Order for Delivery"
        align="center"
      >
        {dispatchTarget && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-[#14201B] rounded-[20px] border border-[#DCE5DE] dark:border-[#25372E] shadow-[0_24px_60px_-15px_rgba(16,58,45,0.32)] overflow-hidden my-auto"
          >
            <div className="px-5 py-4 bg-gradient-to-b from-[#EAF2F4] to-white dark:from-[#17282D] dark:to-[#14201B] border-b border-[#C9DDE2] dark:border-[#253E45] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[12px] bg-[#1E5B6B] text-white flex items-center justify-center shrink-0">
                  <Bike className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-[15px] font-bold text-[#14231C] dark:text-[#F2F5F0]">
                    Send for Delivery
                  </h3>
                  <p className="text-[11.5px] text-[#64736B] dark:text-[#9AA89F] tabular-nums">
                    #{formatOrderCode(dispatchTarget.id)} · {dispatchTarget.customerName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDispatchTarget(null);
                  setRiderInput('');
                }}
                aria-label="Close dispatch dialog"
                className="w-8 h-8 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-white/80 dark:bg-[#0D1512] text-[#64736B] hover:text-[#14231C] flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-4 space-y-3.5">
              {dispatchTarget.deliveryAddress && (
                <div className="rounded-[10px] bg-[#F6F9F6] dark:bg-[#0D1512] border border-[#E3EAE5] dark:border-[#25372E] p-3 text-xs text-[#42524A] dark:text-[#C5D1C9]">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-[#64736B]">
                    Delivery Address
                  </p>
                  <p className="font-semibold text-[#14231C] dark:text-[#F2F5F0] mt-0.5">
                    {dispatchTarget.deliveryAddress}
                  </p>
                </div>
              )}

              <div>
                <label
                  htmlFor="dispatch-rider-input"
                  className="block text-xs font-bold text-[#14231C] dark:text-[#F2F5F0] mb-1.5"
                >
                  Rider Name <span className="font-normal text-[#64736B]">(optional)</span>
                </label>
                <input
                  id="dispatch-rider-input"
                  type="text"
                  value={riderInput}
                  onChange={(e) => setRiderInput(e.target.value)}
                  placeholder="Enter rider name..."
                  className="w-full h-10 px-3 rounded-[10px] border border-[#CFDAD2] dark:border-[#25372E] bg-[#F6F9F6] dark:bg-[#0D1512] text-xs font-medium text-[#14231C] dark:text-[#F2F5F0] focus:outline-none focus:ring-2 focus:ring-[#1E5B6B]/25 focus:border-[#1E5B6B]"
                />
                {Array.isArray(tenant.waiters) && tenant.waiters.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {tenant.waiters.map((name) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setRiderInput(name)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                          riderInput.trim().toLowerCase() === name.toLowerCase()
                            ? 'bg-[#1E5B6B] text-white border-[#1E5B6B]'
                            : 'bg-white dark:bg-[#0D1512] text-[#42524A] border-[#CFDAD2] dark:border-[#25372E] hover:border-[#1E5B6B]'
                        }`}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setDispatchTarget(null);
                    setRiderInput('');
                  }}
                  className="h-9 px-4 rounded-[10px] border border-[#DCE5DE] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-xs font-semibold text-[#14231C] dark:text-[#F2F5F0]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextNotes = withOrderRider(dispatchTarget.notes, riderInput);
                    advanceOrderStatus(dispatchTarget.id, 'out_for_delivery', nextNotes);
                    setDispatchTarget(null);
                    setRiderInput('');
                  }}
                  className="h-9 px-4 rounded-[10px] bg-[#1E5B6B] hover:bg-[#174854] text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                >
                  <Bike className="w-3.5 h-3.5" />
                  Confirm Dispatch
                </button>
              </div>
            </div>
          </div>
        )}
      </ModalPortal>

      {collectTarget && (
        <CollectPaymentModal
          open={Boolean(collectTarget)}
          orderCode={collectTarget.order.id}
          customerName={collectTarget.order.customerName || 'Walk-In Guest'}
          totalAmount={collectTarget.total}
          currency={tenant.currency}
          confirmLabel={
            collectTarget.markDeliveredOnPay
              ? 'Mark Delivered & Paid'
              : 'Confirm Payment'
          }
          submitting={collectingPayment}
          formatMoney={formatMoney}
          onClose={() => {
            if (!collectingPayment) setCollectTarget(null);
          }}
          onConfirm={async (res) => {
            setCollectingPayment(true);
            try {
              const out = await collectOrderPayment({
                orderId: collectTarget.order.id,
                dbId: collectTarget.order.dbId,
                method: res.method,
                amount: collectTarget.total,
                amountReceived: res.amountReceived,
                changeDue: res.changeDue,
                recordedBy: staffUserId,
              });
              if (out.ok) {
                if (collectTarget.markDeliveredOnPay) {
                  advanceOrderStatus(collectTarget.order.id, 'completed');
                  triggerToast(
                    `Delivered & Paid (${formatMoney(collectTarget.total)})`,
                    `Order #${formatOrderCode(collectTarget.order.id)} completed via ${res.method}.`
                  );
                } else {
                  triggerToast(
                    `Payment Collected (${formatMoney(collectTarget.total)})`,
                    `Order #${formatOrderCode(collectTarget.order.id)} marked Paid via ${res.method}.`
                  );
                }
                setCollectTarget(null);
              }
            } finally {
              setCollectingPayment(false);
            }
          }}
        />
      )}
    </div>
  );
}
