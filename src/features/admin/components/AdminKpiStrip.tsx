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
  out_for_delivery: { next: 'completed', label: 'Mark Delivered' },
  completed: null,
  cancelled: null,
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
      bg: tenant.accent || '#176B52',
    },
    {
      label: 'Total Orders',
      value: String(analytics.totalOrders),
      sub: posKdsEnabled ? 'QR Dine-in + Counter POS' : 'Online Delivery & Pickup',
      icon: <ShoppingBag className="w-4 h-4" />,
      bg: tenant.primary || '#103A2D',
    },
    {
      label: 'Avg. Order Value',
      value: formatMoney(analytics.avgOrder),
      sub: analytics.completedCount > 0 ? 'Across settled bills' : 'No settled bills yet',
      icon: <Receipt className="w-4 h-4" />,
      bg: '#B38A4A',
    },
    {
      label: tableQrEnabled ? 'Active Tables' : 'Live Online Orders',
      value: tableQrEnabled
        ? `${analytics.activeTables} / ${analytics.tableCount}`
        : String(orders.filter((o) => o.status !== 'completed').length),
      sub: tableQrEnabled ? 'Live floor occupancy' : 'Active Delivery & Pickup queue',
      icon: tableQrEnabled ? <Users className="w-4 h-4" /> : <Truck className="w-4 h-4" />,
      bg: '#C48A32',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="bg-white rounded-[14px] p-5 border border-[#E3E8DF] shadow-card"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#68736C]">{k.label}</span>
              <div
                className="w-9 h-9 rounded-[10px] flex items-center justify-center text-white"
                style={{ backgroundColor: k.bg }}
              >
                {k.icon}
              </div>
            </div>
            <p className="text-2xl font-extrabold text-[#202C26] mt-3 tabular-nums">
              {k.value}
            </p>
            <span className="inline-block text-[11px] font-medium text-[#A1AAA2] mt-1">
              {k.sub}
            </span>
          </div>
        ))}
      </div>

      {!posKdsEnabled && (
        <div className="bg-white rounded-[14px] p-5 sm:p-6 border border-[#E3E8DF] shadow-card">
          <div className="mb-4">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E6F1EB] text-[#176B52] border border-[#C5DDD1] text-[11px] font-semibold mb-1">
              <Truck className="w-3.5 h-3.5" />
              <span>Online Ordering Website Package</span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-[#202C26]">
              Live Online Orders Queue ({orders.length})
            </h3>
            <p className="text-xs text-[#68736C]">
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
                    className="p-4 rounded-[12px] bg-[#F6F7F3] border border-[#E3E8DF] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#202C26]">{order.id}</span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#E6F1EB] text-[#176B52]">
                          {order.orderType === 'Takeaway' ? 'Pickup' : order.orderType}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#EDF1EA] text-[#202C26]">
                          {order.status}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#68736C]">
                          <Clock className="w-3 h-3" />
                          {order.createdAtMinutesAgo === 0
                            ? 'Just now'
                            : `${order.createdAtMinutesAgo}m ago`}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#68736C]">
                        <span className="font-bold text-[#202C26]">{order.customerName}</span>
                        {order.customerPhone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {order.customerPhone}
                          </span>
                        )}
                        {(order.deliveryAddress || order.notes) && (
                          <span className="inline-flex items-center gap-1">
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
                        <span className="block text-[10px] uppercase font-bold text-[#A1AAA2]">
                          Order Total
                        </span>
                        <span className="text-sm font-extrabold text-[#202C26] tabular-nums">
                          {formatMoney(orderTotal)}
                        </span>
                      </div>
                      {nextAction ? (
                        <button
                          type="button"
                          onClick={() => onAdvanceOrderStatus(order.id, nextAction.next)}
                          className="px-4 min-h-[42px] rounded-[10px] text-xs font-semibold text-white shadow-card transition hover:opacity-95"
                          style={{ backgroundColor: tenant.accent || '#176B52' }}
                        >
                          {nextAction.label}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[10px] bg-[#E7F3EC] text-[#26845B] text-xs font-bold">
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

      <div className="bg-white rounded-[14px] p-5 border border-[#E3E8DF] shadow-card">
        <h3 className="flex items-center gap-2 text-base font-bold text-[#202C26] mb-3">
          <Trophy className="w-4 h-4 text-[#B38A4A]" /> Top Sellers (Database Orders)
        </h3>
        {topSellers.length === 0 ? (
          <p className="text-xs text-[#A1AAA2]">No orders recorded yet.</p>
        ) : (
          <ul className="space-y-2.5">
            {topSellers.map(([name, qty]) => (
              <li key={name}>
                <div className="flex justify-between text-xs font-semibold text-[#202C26] mb-1 tabular-nums">
                  <span className="truncate pr-2">{name}</span>
                  <span>{qty} sold</span>
                </div>
                <div className="h-2 rounded-full bg-[#EDF1EA] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(qty / topMax) * 100}%`,
                      backgroundColor: tenant.accent || '#176B52',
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
