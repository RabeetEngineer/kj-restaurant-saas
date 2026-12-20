'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRightLeft,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Plus,
  RefreshCw,
  Users,
  X,
} from 'lucide-react';
import { useTenant } from '@/features/tenants';
import { useMenu } from '@/features/menu';
import { useOrders } from '@/features/orders';
import type { ReservationItem } from '@/features/reservations/ReservationsView';

type FloorArea = 'Main Hall' | 'Family' | 'Outdoor' | 'VIP';
type TableState = 'Available' | 'Booked' | 'Occupied';

interface CustomTableMeta {
  label: string;
  seats: number;
  area: FloorArea;
  statusOverride?: 'Available' | 'Booked';
}

interface FloorTableRecord {
  label: string;
  seats: number;
  area: FloorArea;
  status: TableState;
  guestName?: string;
  metaText?: string;
}

const AREA_OPTIONS: Array<'All' | FloorArea> = ['All', 'Main Hall', 'Family', 'Outdoor', 'VIP'];
const STATUS_OPTIONS: Array<'All' | TableState> = ['All', 'Available', 'Booked', 'Occupied'];

const STATUS_BADGE: Record<TableState, string> = {
  Available: 'bg-[#DCFCE7] text-[#15803D]',
  Booked: 'bg-[#FEF3C7] text-[#D97706]',
  Occupied: 'bg-[#FEE2E2] text-[#DC2626]',
};

/**
 * Clean top-down illustrated SVG table + chairs matching seating capacity:
 * - 4 seats: square, soft slate/blue-gray (#CBD5E1 / #E2E8F0)
 * - 6 seats: medium rectangle, soft royal blue (#93C5FD / #DBEAFE)
 * - 8-10 seats: wide rectangle, soft amber (#FDE68A / #FEF3C7) or purple for VIP (#D8B4FE / #F3E8FF)
 */
function TableIllustration({ seats, area }: { seats: number; area: FloorArea }) {
  const isLarge = seats >= 8;
  const isMedium = seats >= 5 && seats < 8;

  const palette = isLarge
    ? area === 'VIP'
      ? { table: '#F3E8FF', tableStroke: '#D8B4FE', chair: '#D8B4FE' }
      : { table: '#FEF3C7', tableStroke: '#FDE68A', chair: '#FDE68A' }
    : isMedium
    ? { table: '#DBEAFE', tableStroke: '#93C5FD', chair: '#93C5FD' }
    : { table: '#E2E8F0', tableStroke: '#CBD5E1', chair: '#CBD5E1' };

  if (isLarge) {
    // Wide rectangle with 8-10 chairs (4 top, 4 bottom, 1 left, 1 right for 10)
    const sideChairs = seats >= 10;
    return (
      <svg
        width="160"
        height="88"
        viewBox="0 0 160 88"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Top chairs */}
        <rect x="28" y="8" width="18" height="10" rx="4" fill={palette.chair} />
        <rect x="56" y="8" width="18" height="10" rx="4" fill={palette.chair} />
        <rect x="84" y="8" width="18" height="10" rx="4" fill={palette.chair} />
        <rect x="112" y="8" width="18" height="10" rx="4" fill={palette.chair} />
        {/* Bottom chairs */}
        <rect x="28" y="70" width="18" height="10" rx="4" fill={palette.chair} />
        <rect x="56" y="70" width="18" height="10" rx="4" fill={palette.chair} />
        <rect x="84" y="70" width="18" height="10" rx="4" fill={palette.chair} />
        <rect x="112" y="70" width="18" height="10" rx="4" fill={palette.chair} />
        {/* Side chairs for 10 seats */}
        {sideChairs && (
          <>
            <rect x="6" y="34" width="10" height="20" rx="4" fill={palette.chair} />
            <rect x="144" y="34" width="10" height="20" rx="4" fill={palette.chair} />
          </>
        )}
        {/* Table top */}
        <rect
          x="20"
          y="22"
          width="120"
          height="44"
          rx="10"
          fill={palette.table}
          stroke={palette.tableStroke}
          strokeWidth="1.5"
        />
      </svg>
    );
  }

  if (isMedium) {
    // Medium rectangle with 6 chairs (3 top, 3 bottom)
    return (
      <svg
        width="136"
        height="88"
        viewBox="0 0 136 88"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Top chairs */}
        <rect x="26" y="8" width="18" height="10" rx="4" fill={palette.chair} />
        <rect x="59" y="8" width="18" height="10" rx="4" fill={palette.chair} />
        <rect x="92" y="8" width="18" height="10" rx="4" fill={palette.chair} />
        {/* Bottom chairs */}
        <rect x="26" y="70" width="18" height="10" rx="4" fill={palette.chair} />
        <rect x="59" y="70" width="18" height="10" rx="4" fill={palette.chair} />
        <rect x="92" y="70" width="18" height="10" rx="4" fill={palette.chair} />
        {/* Table top */}
        <rect
          x="18"
          y="22"
          width="100"
          height="44"
          rx="10"
          fill={palette.table}
          stroke={palette.tableStroke}
          strokeWidth="1.5"
        />
      </svg>
    );
  }

  // Square table with 4 chairs
  return (
    <svg
      width="104"
      height="88"
      viewBox="0 0 104 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="42" y="6" width="20" height="10" rx="4" fill={palette.chair} />
      <rect x="42" y="72" width="20" height="10" rx="4" fill={palette.chair} />
      <rect x="10" y="34" width="10" height="20" rx="4" fill={palette.chair} />
      <rect x="84" y="34" width="10" height="20" rx="4" fill={palette.chair} />
      <rect
        x="24"
        y="20"
        width="56"
        height="48"
        rx="10"
        fill={palette.table}
        stroke={palette.tableStroke}
        strokeWidth="1.5"
      />
    </svg>
  );
}

function inferDefaultSeats(idx: number): number {
  const cycle = [4, 4, 6, 6, 4, 8, 6, 10];
  return cycle[idx % cycle.length];
}

function inferDefaultArea(idx: number): FloorArea {
  const cycle: FloorArea[] = ['Main Hall', 'Main Hall', 'Family', 'Family', 'Outdoor', 'VIP'];
  return cycle[idx % cycle.length];
}

export function TablesFloorMapView() {
  const router = useRouter();
  const { tenant, triggerToast } = useTenant();
  const { tables, refetch: refetchMenu } = useMenu();
  const { orders, refetch: refetchOrders, setPosSelectedTable } = useOrders();

  const metaStorageKey = `kj-tables-meta-${tenant.id || 'default'}`;
  const reservationsStorageKey = `kj-reservations-${tenant.id || 'default'}`;

  const [areaFilter, setAreaFilter] = useState<'All' | FloorArea>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | TableState>('All');
  const [customMeta, setCustomMeta] = useState<CustomTableMeta[]>([]);
  const [reservations, setReservations] = useState<ReservationItem[]>([]);
  const [showUpcoming, setShowUpcoming] = useState(true);

  const [selectedTable, setSelectedTable] = useState<FloorTableRecord | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newTableLabel, setNewTableLabel] = useState('');
  const [newTableSeats, setNewTableSeats] = useState(4);
  const [newTableArea, setNewTableArea] = useState<FloorArea>('Main Hall');

  // Load tenant-scoped table metadata and reservations
  useEffect(() => {
    try {
      const rawMeta = window.localStorage.getItem(metaStorageKey);
      if (rawMeta) {
        const parsed = JSON.parse(rawMeta) as CustomTableMeta[];
        setCustomMeta(Array.isArray(parsed) ? parsed : []);
      } else {
        setCustomMeta([]);
      }
    } catch {
      setCustomMeta([]);
    }

    try {
      const rawRes = window.localStorage.getItem(reservationsStorageKey);
      if (rawRes) {
        const parsed = JSON.parse(rawRes) as ReservationItem[];
        setReservations(Array.isArray(parsed) ? parsed : []);
      } else {
        setReservations([]);
      }
    } catch {
      setReservations([]);
    }
  }, [metaStorageKey, reservationsStorageKey]);

  const persistMeta = (next: CustomTableMeta[]) => {
    setCustomMeta(next);
    try {
      window.localStorage.setItem(metaStorageKey, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  // Merge DB/menu tables + any locally added custom tables
  const floorTables = useMemo<FloorTableRecord[]>(() => {
    const baseLabels = tables.filter(
      (t) => !t.toLowerCase().includes('takeaway') && !t.toLowerCase().includes('delivery')
    );
    const metaByLabel = new Map<string, CustomTableMeta>();
    for (const m of customMeta) metaByLabel.set(m.label.toLowerCase(), m);

    const seen = new Set<string>();
    const combinedLabels: string[] = [];
    for (const lbl of baseLabels) {
      const key = lbl.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        combinedLabels.push(lbl);
      }
    }
    for (const m of customMeta) {
      const key = m.label.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        combinedLabels.push(m.label);
      }
    }

    return combinedLabels.map((label, idx) => {
      const meta = metaByLabel.get(label.toLowerCase());
      const seats = meta?.seats ?? inferDefaultSeats(idx);
      const area = meta?.area ?? inferDefaultArea(idx);

      const activeOrder = orders.find(
        (o) =>
          o.status !== 'completed' &&
          o.table?.trim().toLowerCase() === label.trim().toLowerCase()
      );
      const bookedRes = reservations.find(
        (r) =>
          r.status === 'Booked' &&
          r.table?.trim().toLowerCase() === label.trim().toLowerCase()
      );

      let status: TableState = meta?.statusOverride ?? 'Available';
      let guestName: string | undefined;
      let metaText: string | undefined;

      if (activeOrder) {
        status = 'Occupied';
        guestName = activeOrder.customerName || 'Walk-in Guest';
        const timeStr = activeOrder.createdAt
          ? new Date(activeOrder.createdAt).toLocaleTimeString([], {
              hour: 'numeric',
              minute: '2-digit',
            })
          : `${activeOrder.createdAtMinutesAgo ?? 0}m ago`;
        metaText = `${timeStr} · Order #${activeOrder.id}`;
      } else if (bookedRes) {
        status = 'Booked';
        guestName = bookedRes.guestName;
        metaText = `${bookedRes.date} · ${bookedRes.time} · ${bookedRes.guests} guests`;
      }

      return { label, seats, area, status, guestName, metaText };
    });
  }, [tables, customMeta, orders, reservations]);

  const filteredTables = useMemo(() => {
    return floorTables.filter((t) => {
      if (areaFilter !== 'All' && t.area !== areaFilter) return false;
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      return true;
    });
  }, [floorTables, areaFilter, statusFilter]);

  const upcomingReservations = useMemo(
    () => reservations.filter((r) => r.status === 'Booked').slice(0, 6),
    [reservations]
  );

  const handleAddTable = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newTableLabel.trim();
    if (!label) {
      triggerToast('Table Name Required', 'Enter a table name (e.g. Table 9).', 'warning');
      return;
    }
    const existing = customMeta.filter(
      (m) => m.label.toLowerCase() !== label.toLowerCase()
    );
    persistMeta([...existing, { label, seats: newTableSeats, area: newTableArea }]);
    setNewTableLabel('');
    setNewTableSeats(4);
    setNewTableArea('Main Hall');
    setAddModalOpen(false);
    triggerToast('Table Added', `${label} (${newTableSeats} seats) added to ${newTableArea}.`);
  };

  const handleToggleTableStatus = (tbl: FloorTableRecord, nextStatus: 'Available' | 'Booked') => {
    const existingIdx = customMeta.findIndex(
      (m) => m.label.toLowerCase() === tbl.label.toLowerCase()
    );
    const updated: CustomTableMeta = {
      label: tbl.label,
      seats: tbl.seats,
      area: tbl.area,
      statusOverride: nextStatus,
    };
    const nextList =
      existingIdx >= 0
        ? customMeta.map((m, i) => (i === existingIdx ? updated : m))
        : [...customMeta, updated];
    persistMeta(nextList);
    setSelectedTable(null);
    triggerToast(`${tbl.label} Updated`, `Status marked as ${nextStatus}.`);
  };

  const handleStartOrder = (tbl: FloorTableRecord) => {
    setPosSelectedTable(tbl.label);
    setSelectedTable(null);
    router.push(`/pos?table=${encodeURIComponent(tbl.label)}`);
  };

  return (
    <div className="space-y-5">
      {/* 1. Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-[22px] font-bold text-[#111827] dark:text-white tracking-[-0.01em]">
            Tables
          </h1>
          <button
            type="button"
            onClick={() => {
              refetchMenu();
              refetchOrders();
              triggerToast('Refreshed', 'Floor map synced with live orders.');
            }}
            title="Refresh tables"
            aria-label="Refresh tables"
            className="w-9 h-9 rounded-full border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-[#6B7280] hover:text-[#0D6EFD] hover:border-[#BFDBFE] flex items-center justify-center transition shadow-card"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Floor/Area filter pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {AREA_OPTIONS.map((area) => {
              const active = areaFilter === area;
              return (
                <button
                  key={area}
                  type="button"
                  onClick={() => setAreaFilter(area)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap transition ${
                    active
                      ? 'bg-[#0D6EFD] text-white border-[#0D6EFD] shadow-card'
                      : 'bg-white dark:bg-[#111A2E] text-[#6B7280] dark:text-[#94A3B8] border-[#E5E7EB] dark:border-[#1E293B] hover:border-[#BFDBFE] hover:text-[#0D6EFD]'
                  }`}
                >
                  {area}
                </button>
              );
            })}
          </div>

          {/* Status Filter */}
          <select
            aria-label="Filter by table status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | TableState)}
            className="h-9 px-3 rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-white dark:bg-[#111A2E] text-xs font-semibold text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {/* + Add Table button */}
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D6EFD] hover:bg-[#0A58CA] text-white text-xs font-semibold transition shadow-card"
          >
            <Plus className="w-4 h-4" />
            <span>Add Table</span>
          </button>
        </div>
      </div>

      {/* 2. 4-Column Illustrated Table Grid */}
      {filteredTables.length === 0 ? (
        <div className="bg-white dark:bg-[#111A2E] rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#1E293B] p-12 flex flex-col items-center justify-center text-center">
          <p className="text-sm font-bold text-[#111827] dark:text-white">
            No tables configured for {tenant?.name || 'Karobar Jadeed'}
          </p>
          <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] mt-1 max-w-sm">
            {areaFilter !== 'All' || statusFilter !== 'All'
              ? 'No tables match your current filters.'
              : 'Click "+ Add Table" to add tables to your floor map.'}
          </p>
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D6EFD] hover:bg-[#0A58CA] text-white text-xs font-semibold transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Add First Table
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredTables.map((tbl) => (
            <button
              key={tbl.label}
              type="button"
              onClick={() => setSelectedTable(tbl)}
              className="bg-white dark:bg-[#111A2E] rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] p-5 flex flex-col items-center text-center hover:border-[#BFDBFE] hover:shadow-sm transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30"
            >
              <TableIllustration seats={tbl.seats} area={tbl.area} />

              <p className="text-[15px] font-bold text-[#111827] dark:text-white mt-3">
                {tbl.label}
              </p>

              <p className="text-xs font-medium text-[#F59E0B] mt-1 inline-flex items-center gap-1 tabular-nums">
                <Users className="w-3.5 h-3.5" />
                {tbl.seats} seats
              </p>

              <span
                className={`mt-2.5 px-2.5 py-0.5 rounded-md text-[11px] font-medium ${
                  STATUS_BADGE[tbl.status]
                }`}
              >
                {tbl.status}
              </span>

              {tbl.status !== 'Available' && tbl.guestName && (
                <div className="border-t border-[#F3F4F6] dark:border-[#1E293B] w-full mt-3 pt-2.5">
                  <p className="text-xs font-bold text-[#111827] dark:text-white truncate">
                    {tbl.guestName}
                  </p>
                  {tbl.metaText && (
                    <p className="text-[11px] text-[#D97706] mt-0.5 truncate tabular-nums">
                      {tbl.metaText}
                    </p>
                  )}
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      {/* 3. Upcoming Reservations Collapsible Card */}
      <section className="bg-white dark:bg-[#111A2E] rounded-xl border border-[#E5E7EB] dark:border-[#1E293B] p-4 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#D97706]" />
            <h2 className="text-sm font-bold text-[#111827] dark:text-white">
              Upcoming Reservations
            </h2>
            <span className="text-xs font-semibold text-[#6B7280] tabular-nums">
              ({upcomingReservations.length})
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowUpcoming((v) => !v)}
            className="border border-[#FDE68A] bg-[#FFFBEB] text-[#D97706] px-3 py-1 rounded-lg text-xs font-medium hover:bg-[#FEF3C7] transition"
          >
            {showUpcoming ? 'Hide' : 'Show'}
          </button>
        </div>

        {showUpcoming && (
          <div className="mt-3 pt-3 border-t border-[#F3F4F6] dark:border-[#1E293B]">
            {upcomingReservations.length === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280]">
                <span>No upcoming booked reservations right now.</span>
                <Link
                  href="/reservations"
                  className="font-semibold text-[#0D6EFD] hover:text-[#0A58CA] hover:underline"
                >
                  Open Reservations →
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {upcomingReservations.map((res) => (
                  <Link
                    key={res.id}
                    href="/reservations"
                    className="rounded-lg border border-[#E5E7EB] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] p-3 hover:border-[#BFDBFE] transition flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#111827] dark:text-white truncate">
                        {res.guestName}
                      </p>
                      <p className="text-[11px] text-[#6B7280] truncate tabular-nums">
                        {res.date} · {res.time} · {res.table}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-[#FEF3C7] text-[#D97706] text-[10px] font-semibold shrink-0 tabular-nums">
                      {res.guests} guests
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Table Action Modal */}
      {selectedTable && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Manage ${selectedTable.label}`}
          onClick={() => setSelectedTable(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#111A2E] rounded-2xl border border-[#E5E7EB] dark:border-[#1E293B] shadow-2xl w-full max-w-sm overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#E5E7EB] dark:border-[#1E293B] flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#111827] dark:text-white">
                  {selectedTable.label}
                </h2>
                <p className="text-xs text-[#6B7280]">
                  {selectedTable.area} · {selectedTable.seats} seats · {selectedTable.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTable(null)}
                aria-label="Close modal"
                className="w-8 h-8 rounded-lg border border-[#E5E7EB] flex items-center justify-center text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2">
              <button
                type="button"
                onClick={() => handleStartOrder(selectedTable)}
                className="w-full h-10 rounded-lg bg-[#0D6EFD] hover:bg-[#0A58CA] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition"
              >
                <CreditCard className="w-4 h-4" />
                Start Order in POS
              </button>

              <Link
                href="/reservations"
                onClick={() => setSelectedTable(null)}
                className="w-full h-10 rounded-lg border border-[#E5E7EB] bg-white text-[#111827] text-xs font-semibold inline-flex items-center justify-center gap-2 hover:border-[#BFDBFE] hover:text-[#0D6EFD] transition"
              >
                <CalendarClock className="w-4 h-4" />
                View Reservations
              </Link>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleToggleTableStatus(selectedTable, 'Available')}
                  className="h-9 rounded-lg border border-[#E5E7EB] bg-white text-[#15803D] text-xs font-semibold inline-flex items-center justify-center gap-1 hover:bg-[#DCFCE7]/50 transition"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Mark Available
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleTableStatus(selectedTable, 'Booked')}
                  className="h-9 rounded-lg border border-[#E5E7EB] bg-white text-[#D97706] text-xs font-semibold inline-flex items-center justify-center gap-1 hover:bg-[#FEF3C7]/60 transition"
                >
                  <CalendarClock className="w-3.5 h-3.5" />
                  Mark Booked
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedTable(null);
                  triggerToast(
                    'Transfer / Merge Table',
                    `Select destination table from POS floor view for ${selectedTable.label}.`
                  );
                }}
                className="w-full h-9 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] text-[#6B7280] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:text-[#111827] transition"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                Transfer / Merge Table
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Table Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add Table"
          onClick={() => setAddModalOpen(false)}
        >
          <form
            onSubmit={handleAddTable}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#111A2E] rounded-2xl border border-[#E5E7EB] dark:border-[#1E293B] shadow-2xl w-full max-w-sm overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#E5E7EB] dark:border-[#1E293B] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111827] dark:text-white">Add Table</h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Close modal"
                className="w-8 h-8 rounded-lg border border-[#E5E7EB] flex items-center justify-center text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1">
                  Table Name *
                </label>
                <input
                  type="text"
                  required
                  value={newTableLabel}
                  onChange={(e) => setNewTableLabel(e.target.value)}
                  placeholder="e.g. Table 9"
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30 focus:border-[#0D6EFD]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1">
                    Seats
                  </label>
                  <select
                    value={newTableSeats}
                    onChange={(e) => setNewTableSeats(Number(e.target.value))}
                    className="w-full h-10 px-2.5 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30"
                  >
                    <option value={4}>4 seats</option>
                    <option value={6}>6 seats</option>
                    <option value={8}>8 seats</option>
                    <option value={10}>10 seats</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111827] dark:text-slate-200 mb-1">
                    Area
                  </label>
                  <select
                    value={newTableArea}
                    onChange={(e) => setNewTableArea(e.target.value as FloorArea)}
                    className="w-full h-10 px-2.5 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0D6EFD]/30"
                  >
                    <option value="Main Hall">Main Hall</option>
                    <option value="Family">Family</option>
                    <option value="Outdoor">Outdoor</option>
                    <option value="VIP">VIP</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-[#E5E7EB] bg-[#F8FAFC] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="h-9 px-4 rounded-lg border border-[#E5E7EB] bg-white text-xs font-semibold text-[#111827] hover:bg-[#F3F4F6] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 px-5 rounded-lg bg-[#0D6EFD] hover:bg-[#0A58CA] text-white text-xs font-semibold transition shadow-card"
              >
                Save Table
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
