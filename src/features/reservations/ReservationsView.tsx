'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  LayoutGrid,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  StickyNote,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useTenant } from '@/features/tenants';
import { useMenu } from '@/features/menu';

export type ReservationStatus = 'Booked' | 'Paid' | 'Cancelled';

export interface ReservationItem {
  id: string;
  guestName: string;
  phone: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  table: string;
  guests: number;
  status: ReservationStatus;
  note: string;
  createdAt: string; // ISO string
}

interface ReservationFormState {
  guestName: string;
  phone: string;
  date: string;
  time: string;
  table: string;
  guests: number;
  status: ReservationStatus;
  note: string;
}

const STATUS_BADGE: Record<ReservationStatus, string> = {
  Booked: 'bg-[#E7F3EC] text-[#26845B]',
  Paid: 'bg-[#E6F1EB] text-[#176B52]',
  Cancelled: 'bg-[#F9EAEA] text-[#C45454]',
};

function formatDateBadge(dateStr: string): { monthDay: string; year: string } {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { monthDay: dateStr || 'TBD', year: '' };
  }
  const month = parsed.toLocaleString('en-US', { month: 'short' });
  const day = String(parsed.getDate()).padStart(2, '0');
  return { monthDay: `${month} ${day}`, year: String(parsed.getFullYear()) };
}

function formatCreatedAt(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function emptyForm(defaultTable: string): ReservationFormState {
  return {
    guestName: '',
    phone: '',
    date: todayIsoDate(),
    time: '19:30',
    table: defaultTable,
    guests: 2,
    status: 'Booked',
    note: '',
  };
}

export function ReservationsView() {
  const { tenant, triggerToast } = useTenant();
  const { tables } = useMenu();

  const storageKey = `kj-reservations-${tenant.id || 'default'}`;
  const tableOptions = useMemo(
    () => (tables.length > 0 ? tables : ['Table 1', 'Table 2', 'Table 3', 'Table 4']),
    [tables]
  );

  const [reservations, setReservations] = useState<ReservationItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ReservationStatus>('All');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ReservationFormState>(() => emptyForm('Table 1'));

  const [noteModalItem, setNoteModalItem] = useState<ReservationItem | null>(null);

  const pageSize = 6;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as ReservationItem[];
        setReservations(Array.isArray(parsed) ? parsed : []);
      } else {
        setReservations([]);
      }
    } catch {
      setReservations([]);
    }
    setHydrated(true);
  }, [storageKey]);

  const persist = (next: ReservationItem[]) => {
    setReservations(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reservations.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.guestName.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.table.toLowerCase().includes(q) ||
        r.note.toLowerCase().includes(q)
      );
    });
  }, [reservations, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm(tableOptions[0] || 'Table 1'));
    setModalOpen(true);
  };

  const openEditModal = (item: ReservationItem) => {
    setEditingId(item.id);
    setForm({
      guestName: item.guestName,
      phone: item.phone,
      date: item.date,
      time: item.time,
      table: item.table,
      guests: item.guests,
      status: item.status,
      note: item.note,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.guestName.trim()) {
      triggerToast('Guest Name Required', 'Please enter the guest name.', 'warning');
      return;
    }

    if (editingId) {
      const next = reservations.map((r) =>
        r.id === editingId ? { ...r, ...form, guestName: form.guestName.trim() } : r
      );
      persist(next);
      triggerToast('Reservation Updated', `Updated booking for ${form.guestName.trim()}.`);
    } else {
      const newItem: ReservationItem = {
        id: `res-${Date.now()}`,
        ...form,
        guestName: form.guestName.trim(),
        createdAt: new Date().toISOString(),
      };
      persist([newItem, ...reservations]);
      triggerToast('Reservation Added', `Booked ${form.table} for ${form.guestName.trim()}.`);
    }

    setModalOpen(false);
    setEditingId(null);
  };

  const handleDelete = (item: ReservationItem) => {
    const next = reservations.filter((r) => r.id !== item.id);
    persist(next);
    triggerToast('Reservation Deleted', `Removed booking for ${item.guestName}.`, 'warning');
  };

  const handleRefresh = () => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as ReservationItem[];
        setReservations(Array.isArray(parsed) ? parsed : []);
      }
    } catch {
      // Ignore
    }
    triggerToast('Refreshed', 'Reservations list synced.');
  };

  return (
    <div className="space-y-5">
      {/* 1. Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-[22px] font-bold text-[#202C26] dark:text-[#F2F5F0] tracking-[-0.01em]">
            Reservations
          </h1>
          <button
            type="button"
            onClick={handleRefresh}
            title="Refresh reservations"
            aria-label="Refresh reservations"
            className="w-9 h-9 rounded-full border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#68736C] hover:text-[#176B52] hover:border-[#C5DDD1] flex items-center justify-center transition shadow-card"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#A1AAA2] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search reservations..."
              aria-label="Search reservations"
              className="w-44 sm:w-52 h-9 pl-9 pr-3 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-sm text-[#202C26] dark:text-[#F2F5F0] placeholder:text-[#A1AAA2] focus:outline-none focus:ring-2 focus:ring-[#176B52]/25 focus:border-[#176B52]"
            />
          </div>

          <select
            aria-label="Filter by reservation status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'All' | ReservationStatus);
              setPage(1);
            }}
            className="h-9 px-3 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-sm font-medium text-[#202C26] dark:text-[#F2F5F0] focus:outline-none focus:ring-2 focus:ring-[#176B52]/25"
          >
            <option value="All">All</option>
            <option value="Booked">Booked</option>
            <option value="Paid">Paid</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#176B52] hover:bg-[#125640] text-white text-sm font-semibold transition shadow-card"
          >
            <Plus className="w-4 h-4" />
            <span>Add New</span>
          </button>
        </div>
      </div>

      {/* 2. 2-Column Reservations Card Grid */}
      {!hydrated ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[0, 1].map((n) => (
            <div
              key={n}
              className="h-44 rounded-[14px] border border-[#E3E8DF] bg-white animate-pulse"
            />
          ))}
        </div>
      ) : paginated.length === 0 ? (
        <div className="bg-white dark:bg-[#14201B] rounded-[14px] border border-dashed border-[#D2DAD0] dark:border-[#25372E] p-12 flex flex-col items-center justify-center text-center shadow-card">
          <div className="w-12 h-12 rounded-[12px] bg-[#E6F1EB] text-[#176B52] flex items-center justify-center mb-3">
            <Users className="w-6 h-6" />
          </div>
          <h2 className="text-sm font-bold text-[#202C26] dark:text-[#F2F5F0]">
            No reservations found for {tenant?.name || 'Karobar Jadeed'}
          </h2>
          <p className="text-xs text-[#68736C] dark:text-[#9AA89F] mt-1 max-w-sm">
            {searchQuery || statusFilter !== 'All'
              ? 'Try adjusting your search or status filter.'
              : 'Click "+ Add New" to schedule a table booking.'}
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#176B52] hover:bg-[#125640] text-white text-xs font-semibold transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Add First Reservation
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {paginated.map((item) => {
            const badge = formatDateBadge(item.date);
            return (
              <article
                key={item.id}
                className="bg-white dark:bg-[#14201B] rounded-[14px] border border-[#E3E8DF] dark:border-[#25372E] p-4 flex flex-col gap-3 shadow-card"
              >
                <div className="flex items-start gap-3">
                  <div className="bg-[#103A2D] text-white rounded-[10px] w-14 py-1.5 text-center shrink-0">
                    <p className="text-xs font-bold leading-tight">{badge.monthDay}</p>
                    <p className="text-[11px] text-[#C7DBD1] leading-tight mt-0.5 tabular-nums">
                      {badge.year}
                    </p>
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="text-[16px] font-bold text-[#202C26] dark:text-[#F2F5F0] truncate">
                      {item.guestName}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#68736C] dark:text-[#9AA89F]">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        {item.time}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <LayoutGrid className="w-3.5 h-3.5" />
                        Table : {item.table.replace(/^table\s*/i, '')}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="w-3.5 h-3.5" />
                        Guests : {item.guests}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#68736C] dark:text-[#9AA89F]">Created on</span>
                    <span className="font-medium text-[#202C26] dark:text-[#F2F5F0] tabular-nums">
                      {formatCreatedAt(item.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#68736C] dark:text-[#9AA89F]">Status</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        STATUS_BADGE[item.status]
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E3E8DF] dark:border-[#25372E] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setNoteModalItem(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-xs font-medium text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#EDF1EA] dark:hover:bg-[#1B2A23] transition"
                  >
                    <StickyNote className="w-3.5 h-3.5 text-[#68736C]" />
                    View Note
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      title="Edit reservation"
                      aria-label={`Edit reservation for ${item.guestName}`}
                      className="w-8 h-8 rounded-full border border-[#E3E8DF] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-[#68736C] hover:text-[#176B52] hover:border-[#C5DDD1] flex items-center justify-center transition"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      title="Delete reservation"
                      aria-label={`Delete reservation for ${item.guestName}`}
                      className="w-8 h-8 rounded-full border border-[#ECCACA] bg-white dark:bg-[#14201B] text-[#C45454] hover:bg-[#F9EAEA] flex items-center justify-center transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination Row */}
      {filtered.length > 0 && (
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

      {/* Add / Edit Reservation Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[120] bg-[#0B221B]/50 backdrop-blur-[3px] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit Reservation' : 'Add Reservation'}
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#14201B] rounded-[20px] border border-[#DCE5DE] dark:border-[#25372E] shadow-[0_24px_60px_-15px_rgba(16,58,45,0.32)] w-full max-w-lg max-h-[calc(100dvh-3rem)] flex flex-col overflow-hidden my-auto"
          >
            <div className="px-5 py-4 bg-gradient-to-b from-[#F4F8F5] to-white dark:from-[#1A2922] dark:to-[#14201B] border-b border-[#E3EAE5] dark:border-[#25372E] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#202C26] dark:text-[#F2F5F0]">
                {editingId ? 'Edit Reservation' : 'Add Reservation'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="w-8 h-8 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] flex items-center justify-center text-[#68736C] hover:text-[#202C26] hover:bg-[#EDF1EA] transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1 min-h-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] mb-1">
                    Guest Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.guestName}
                    onChange={(e) => setForm((f) => ({ ...f, guestName: e.target.value }))}
                    placeholder="e.g. Ayesha Khan"
                    className="w-full h-10 px-3 rounded-[10px] border border-[#D2DAD0] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-sm text-[#202C26] dark:text-[#F2F5F0] focus:outline-none focus:ring-2 focus:ring-[#176B52]/20 focus:border-[#176B52]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] mb-1">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="03xx xxxxxxx"
                    className="w-full h-10 px-3 rounded-[10px] border border-[#D2DAD0] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-sm text-[#202C26] dark:text-[#F2F5F0] focus:outline-none focus:ring-2 focus:ring-[#176B52]/20 focus:border-[#176B52]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                    className="w-full h-10 px-3 rounded-[10px] border border-[#D2DAD0] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-sm text-[#202C26] dark:text-[#F2F5F0] tabular-nums focus:outline-none focus:border-[#176B52]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] mb-1">
                    Time
                  </label>
                  <input
                    type="time"
                    value={form.time}
                    onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
                    className="w-full h-10 px-3 rounded-[10px] border border-[#D2DAD0] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-sm text-[#202C26] dark:text-[#F2F5F0] tabular-nums focus:outline-none focus:border-[#176B52]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] mb-1">
                    Table
                  </label>
                  <select
                    value={form.table}
                    onChange={(e) => setForm((f) => ({ ...f, table: e.target.value }))}
                    className="w-full h-10 px-2.5 rounded-[10px] border border-[#D2DAD0] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-sm text-[#202C26] dark:text-[#F2F5F0] focus:outline-none focus:border-[#176B52]"
                  >
                    {tableOptions.map((tbl) => (
                      <option key={tbl} value={tbl}>
                        {tbl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] mb-1">
                    Guests
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={form.guests}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, guests: Math.max(1, Number(e.target.value) || 1) }))
                    }
                    className="w-full h-10 px-3 rounded-[10px] border border-[#D2DAD0] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-sm text-[#202C26] dark:text-[#F2F5F0] tabular-nums focus:outline-none focus:border-[#176B52]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, status: e.target.value as ReservationStatus }))
                    }
                    className="w-full h-10 px-2.5 rounded-[10px] border border-[#D2DAD0] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-sm text-[#202C26] dark:text-[#F2F5F0] focus:outline-none focus:border-[#176B52]"
                  >
                    <option value="Booked">Booked</option>
                    <option value="Paid">Paid</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] mb-1">
                  Note
                </label>
                <textarea
                  rows={3}
                  value={form.note}
                  onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                  placeholder="Special requests, seating preference, birthday cake..."
                  className="w-full p-3 rounded-[10px] border border-[#D2DAD0] dark:border-[#25372E] bg-white dark:bg-[#0D1512] text-sm text-[#202C26] dark:text-[#F2F5F0] focus:outline-none focus:ring-2 focus:ring-[#176B52]/20 focus:border-[#176B52]"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-[#E3E8DF] dark:border-[#25372E] bg-[#F6F7F3] dark:bg-[#0D1512] flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 px-4 rounded-[10px] border border-[#D2DAD0] dark:border-[#25372E] bg-white dark:bg-[#14201B] text-xs font-semibold text-[#202C26] dark:text-[#F2F5F0] hover:bg-[#EDF1EA] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 px-5 rounded-[10px] bg-[#176B52] hover:bg-[#125640] text-white text-xs font-semibold transition shadow-card"
              >
                Save Reservation
              </button>
            </div>
          </form>
        </div>
      )}

      {/* View Note Modal */}
      {noteModalItem && (
        <div
          className="fixed inset-0 z-50 bg-[#103A2D]/45 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Reservation Note"
          onClick={() => setNoteModalItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#14201B] rounded-[16px] border border-[#E3E8DF] dark:border-[#25372E] shadow-elevated w-full max-w-md max-h-[90vh] overflow-y-auto"
          >
            <div className="px-5 py-4 border-b border-[#E3E8DF] dark:border-[#25372E] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#202C26] dark:text-[#F2F5F0]">
                Note — {noteModalItem.guestName}
              </h2>
              <button
                type="button"
                onClick={() => setNoteModalItem(null)}
                aria-label="Close note"
                className="w-8 h-8 rounded-[9px] border border-[#E3E8DF] dark:border-[#25372E] flex items-center justify-center text-[#68736C] hover:text-[#202C26] hover:bg-[#EDF1EA] transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 text-sm text-[#202C26] dark:text-[#F2F5F0] leading-relaxed">
              {noteModalItem.note?.trim()
                ? noteModalItem.note
                : 'No special notes recorded for this reservation.'}
            </div>

            <div className="px-5 py-3 border-t border-[#E3E8DF] dark:border-[#25372E] bg-[#F6F7F3] dark:bg-[#0D1512] flex justify-end">
              <button
                type="button"
                onClick={() => setNoteModalItem(null)}
                className="h-9 px-4 rounded-[10px] bg-[#176B52] hover:bg-[#125640] text-white text-xs font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
