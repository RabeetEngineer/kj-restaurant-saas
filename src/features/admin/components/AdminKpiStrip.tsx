'use client';

import React, { useMemo } from 'react';
import {
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Trophy,
  Truck,
  Users,
} from 'lucide-react';
import { TenantConfig } from '@/features/tenants';
import { Order, OrderStatus } from '@/features/orders';
import { EmptyState } from '@/shared/components/ui/states';

interface AdminKpiStripProps {
  tenant: TenantConfig;
  orders: Order[];
  tables: string[];
  getItemPrice: (item: Order['items'][number]) => number;
  formatMoney: (amount: number) => string;
  onAdvanceOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
}

const NEXT_STATUS: Record<OrderStatus, { next: OrderStatus; label: string } | null> = {
  pending: { next: 'preparing', label: 'Accept & Prepare' },
  preparing: { next: 'ready', label: 'Mark Ready' },
  ready: { next: 'completed', label: 'Complete Order' },
  completed: null,
};

export function AdminKpiStrip({
  tenant,
  orders,
  tables,
  getItemPrice,
  formatMoney,
  onAdvanceOrderStatus,
}: AdminKpiStripProps) {
  const tableQrEnabled = Boolean(tenant.enableTableQr ?? tenant.enable_table_qr);
  const posKdsEnabled = Boolean(tenant.enablePosKds ?? tenant.enable_pos_kds);

  const analytics = useMemo(() => {
    const completedOrders = orders.filter((o) => o.status === 'completed');
    const totalRevenue = completedOrders.reduce(
      (sum, o) => sum + o.items.reduce((s, i) => s + getItemPrice(i) * i.qty, 0),
      0
    );
    const totalOrders = orders.length;
    const avgOrder =
      completedOrders.length > 0 ? Math.round(totalRevenue / completedOrders.length) : 0;
    const diningTables = tables.filter((t) => t !== 'Takeaway');
    const activeTables = new Set(
      orders
        .filter((o) => o.status !== 'completed' && o.table !== 'Takeaway')
        .map((o) => o.table)
    ).size;
    return {
      totalRevenue,
      totalOrders,
      completedCount: completedOrders.length,
      avgOrder,
      activeTables,
      tableCount: diningTables.length,
    };
  }, [orders, getItemPrice, tables]);

  const topSellers = useMemo(() => {
    const byName = new Map<string, number>();
    orders.forEach((o) =>
      o.items.forEach((i) => byName.set(i.name, (byName.get(i.name) ?? 0) + i.qty))
    );
    return Array.from(byName.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [orders]);
  const topMax = topSellers[0]?.[1] ?? 1;

  const kpis = [
    {
      label: 'Settled Revenue',
      value: formatMoney(analytics.totalRevenue),
      sub: `${analytics.completedCount} completed orders`,
      icon: <TrendingUp className="w-4 h-4" />,
      bg: tenant.accent,
    },
    {
      label: 'Total Orders',
      value: String(analytics.totalOrders),
      sub: posKdsEnabled ? 'QR Dine-in + Counter POS' : 'Online Delivery & Pickup',
      icon: <ShoppingBag className="w-4 h-4" />,
      bg: tenant.primary,
    },
    {
      label: 'Avg. Order Value',
      value: formatMoney(analytics.avgOrder),
      sub: analytics.completedCount > 0 ? 'Across settled bills' : 'No settled bills yet',
      icon: <Receipt className="w-4 h-4" />,
      bg: '#0284C7',
    },
    {
      label: tableQrEnabled ? 'Active Tables' : 'Live Online Orders',
      value: tableQrEnabled
        ? `${analytics.activeTables} / ${analytics.tableCount}`
        : String(orders.filter((o) => o.status !== 'completed').length),
      sub: tableQrEnabled ? 'Live floor occupancy' : 'Active Delivery & Pickup queue',
      icon: tableQrEnabled ? <Users className="w-4 h-4" /> : <Truck className="w-4 h-4" />,
      bg: '#F59E0B',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">{k.label}</span>
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center text-white"
                style={{ backgroundColor: k.bg }}
              >
                {k.icon}
              </div>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 mt-3 tabular-nums">
              {k.value}
            </p>
            <span className="inline-block text-[11px] font-semibold text-slate-500 mt-1">
              {k.sub}
            </span>
          </div>
        ))}
      </div>

      {!posKdsEnabled && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm">
          <div className="mb-4">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-extrabold mb-1">
              <Truck className="w-3.5 h-3.5" />
              <span>Online Ordering Website Package</span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
              Live Online Orders Queue ({orders.length})
            </h3>
            <p className="text-xs text-slate-500">
              Manage incoming Online Delivery &amp; Self-Pickup orders.
            </p>
          </div>

          {orders.length === 0 ? (
            <EmptyState
              icon={<ShoppingBag className="w-6 h-6" />}
              title="No online orders yet"
              description="Customer orders placed from your public storefront will appear here in real time."
            />
          ) : (
            <div className="space-y-3">
              {orders.map((order) => {
                const orderTotal = order.items.reduce(
                  (sum, it) => sum + getItemPrice(it) * it.qty,
                  0
                );
                const nextAction = NEXT_STATUS[order.status];
                return (
                  <div
                    key={order.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900">{order.id}</span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800">
                          {order.orderType === 'Takeaway' ? 'Pickup' : order.orderType}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-slate-200 text-slate-800">
                          {order.status}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                          <Clock className="w-3 h-3" />
                          {order.createdAtMinutesAgo === 0
                            ? 'Just now'
                            : `${order.createdAtMinutesAgo}m ago`}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-700">
                        <span className="font-bold">{order.customerName}</span>
                        {order.customerPhone && (
                          <span className="inline-flex items-center gap-1 text-slate-600">
                            <Phone className="w-3 h-3" /> {order.customerPhone}
                          </span>
                        )}
                        {(order.deliveryAddress || order.notes) && (
                          <span className="inline-flex items-center gap-1 text-slate-600">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              {order.deliveryAddress || order.notes}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
                      <div className="text-left lg:text-right">
                        <span className="block text-[10px] uppercase font-bold text-slate-400">
                          Order Total
                        </span>
                        <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                          {formatMoney(orderTotal)}
                        </span>
                      </div>
                      {nextAction ? (
                        <button
                          type="button"
                          onClick={() => onAdvanceOrderStatus(order.id, nextAction.next)}
                          className="px-4 min-h-[44px] rounded-xl text-xs font-extrabold text-white shadow-xs transition hover:opacity-95"
                          style={{ backgroundColor: tenant.accent }}
                        >
                          {nextAction.label}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-extrabold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Fulfilled
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
        <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 mb-3">
          <Trophy className="w-4 h-4" style={{ color: tenant.accent }} /> Top Sellers (Database Orders)
        </h3>
        {topSellers.length === 0 ? (
          <p className="text-xs text-slate-400">No orders recorded yet.</p>
        ) : (
          <ul className="space-y-2.5">
            {topSellers.map(([name, qty]) => (
              <li key={name}>
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1 tabular-nums">
                  <span className="truncate pr-2">{name}</span>
                  <span>{qty} sold</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(qty / topMax) * 100}%`,
                      backgroundColor: tenant.accent,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
