'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ShoppingBag, Store, Utensils, UtensilsCrossed } from 'lucide-react';
import { useTenant } from '@/features/tenants';
import { useOrders, type Order, type PublicOrderReceipt } from '@/features/orders';
import { useMenu } from './MenuContext';
import { MenuItem } from './types';
import {
  ItemCustomizerModal,
  ItemCustomizer,
  OrderTrackerPill,
  StorefrontCartDrawer,
  StorefrontOrderPanel,
  StorefrontThemeRouter,
  type CheckoutFieldErrors,
  type ConfirmedOrderSummary,
  type StorefrontOrderMode,
} from './components';
import {
  EmptyState,
  ErrorState,
  SkeletonState,
} from '@/shared/components/ui/states';

export { ItemCustomizer };

interface CustomerMenuViewProps {
  tenantSlug?: string;
  initialTable?: string;
  standalone?: boolean;
}

export function CustomerMenuView({
  tenantSlug,
  initialTable,
  standalone = false,
}: CustomerMenuViewProps) {
  const {
    tenants,
    tenant,
    isLoading: tenantLoading,
    error: tenantError,
    refetch: refetchTenants,
    featureFlags,
    setTenantBySlug,
    getItemPrice,
    triggerToast,
  } = useTenant();
  const {
    menu,
    categories,
    categoryRecords,
    tables,
    tableRecords,
    isLoading: menuLoading,
    error: menuError,
    refetch: refetchMenu,
  } = useMenu();
  const {
    orders,
    cart,
    selectedTable,
    setSelectedTable,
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
  } = useOrders();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [customizing, setCustomizing] = useState<MenuItem | null>(null);
  const [trackedReceipt, setTrackedReceipt] = useState<PublicOrderReceipt | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<CheckoutFieldErrors>({});
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrderSummary | null>(null);
  const [urlTableParam, setUrlTableParam] = useState<string | null>(
    initialTable || null
  );
  const [logoFailed, setLogoFailed] = useState<boolean>(false);

  const knownTenant = useMemo(
    () =>
      tenantSlug
        ? tenants.find((t) => t.slug === tenantSlug || t.id === tenantSlug)
        : undefined,
    [tenants, tenantSlug]
  );

  useEffect(() => {
    if (knownTenant) setTenantBySlug(knownTenant.slug);
  }, [knownTenant, setTenantBySlug]);

  useEffect(() => {
    setLogoFailed(false);
  }, [tenant.logoUrl]);

  useEffect(() => {
    const queryTable =
      initialTable ||
      (typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('table') || null
        : null);
    setUrlTableParam(queryTable);
    if (queryTable) {
      setSelectedTable(queryTable);
    }
  }, [initialTable, setSelectedTable]);

  // Real active dining tables from Supabase restaurant_tables
  const diningTables = useMemo(
    () =>
      tableRecords
        .filter((t) => t.isActive && t.label.trim().length > 0)
        .map((t) => t.label.trim()),
    [tableRecords]
  );

  const canDineIn = Boolean(
    (tenant.enableTableQr ?? tenant.enable_table_qr) && diningTables.length > 0
  );
  const canDelivery = Boolean(featureFlags.enable_delivery);

  const availableModes = useMemo<StorefrontOrderMode[]>(() => {
    const modes: StorefrontOrderMode[] = [];
    if (canDineIn) modes.push('Dine-In');
    if (canDelivery) modes.push('Delivery');
    modes.push('Takeaway');
    return modes;
  }, [canDineIn, canDelivery]);

  const [orderMode, setOrderMode] = useState<StorefrontOrderMode>(() => {
    if (initialTable) return 'Dine-In';
    return 'Delivery';
  });

  // Keep selected orderMode valid for the loaded tenant's live flags & URL ?table=
  useEffect(() => {
    if (tenantLoading || menuLoading) return;
    if (urlTableParam && canDineIn) {
      const match = diningTables.find(
        (t) => t.toLowerCase() === urlTableParam.trim().toLowerCase()
      );
      if (match) setSelectedTable(match);
      setOrderMode('Dine-In');
      return;
    }
    setOrderMode((prev) => {
      if (availableModes.includes(prev)) return prev;
      return canDelivery ? 'Delivery' : 'Takeaway';
    });
  }, [
    tenantLoading,
    menuLoading,
    urlTableParam,
    canDineIn,
    canDelivery,
    availableModes,
    diningTables,
    setSelectedTable,
  ]);

  const handleSelectOrderMode = useCallback(
    (mode: StorefrontOrderMode) => {
      setOrderMode(mode);
      if (mode === 'Delivery' || mode === 'Takeaway') {
        setOnlineOrderMode(mode);
      } else if (diningTables.length > 0 && !diningTables.includes(selectedTable)) {
        setSelectedTable(diningTables[0]);
      }
      setFormError(null);
      setFieldErrors({});
    },
    [setOnlineOrderMode, diningTables, selectedTable, setSelectedTable]
  );

  // Restore persistent order tracker per restaurant_id
  useEffect(() => {
    if (!tenant.id || typeof window === 'undefined') return;
    try {
      const saved = window.localStorage.getItem(`kj_order_tracker_${tenant.id}`);
      if (saved) {
        const parsed = JSON.parse(saved) as PublicOrderReceipt;
        if (parsed?.orderCode && parsed?.trackingToken) {
          setTrackedReceipt(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [tenant.id]);

  // Poll public order status via get_public_order_status RPC
  useEffect(() => {
    if (!trackedReceipt || trackedReceipt.status === 'completed') return;
    let cancelled = false;
    const checkStatus = async () => {
      const nextStatus = await pollPublicOrderStatus(
        trackedReceipt.orderCode,
        trackedReceipt.trackingToken
      );
      if (!cancelled && nextStatus && nextStatus !== trackedReceipt.status) {
        setTrackedReceipt((prev) => (prev ? { ...prev, status: nextStatus } : null));
      }
    };
    void checkStatus();
    const id = window.setInterval(() => void checkStatus(), 10000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [trackedReceipt, pollPublicOrderStatus]);

  const persistTrackedOrder = useCallback(
    (receipt: PublicOrderReceipt | null) => {
      setTrackedReceipt(receipt);
      if (!tenant.id || typeof window === 'undefined') return;
      try {
        const key = `kj_order_tracker_${tenant.id}`;
        if (receipt) window.localStorage.setItem(key, JSON.stringify(receipt));
        else window.localStorage.removeItem(key);
      } catch {
        // ignore storage errors
      }
    },
    [tenant.id]
  );

  const isTableQrMode = orderMode === 'Dine-In' && canDineIn;

  const trackedOrder: Order | null = useMemo(() => {
    if (!trackedReceipt) return null;
    const liveMatch = orders.find((o) => o.id === trackedReceipt.orderCode);
    if (liveMatch) return liveMatch;
    return {
      id: trackedReceipt.orderCode,
      dbId: trackedReceipt.orderId,
      table: trackedReceipt.table,
      orderType: trackedReceipt.orderType,
      customerName: 'Guest',
      status: trackedReceipt.status,
      createdAtMinutesAgo: 0,
      notes: '',
      items: [],
    };
  }, [trackedReceipt, orders]);

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menu.filter((item) => {
      const matchesCat =
        selectedCategory === 'All' || item.category === selectedCategory;
      const matchesQuery =
        q === '' ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.nameUrdu ? item.nameUrdu.includes(searchQuery.trim()) : false);
      return matchesCat && matchesQuery;
    });
  }, [menu, selectedCategory, searchQuery]);

  const hasOptions = useCallback(
    (item: MenuItem) =>
      (featureFlags.enable_portions && (item.portions?.length ?? 0) > 0) ||
      (featureFlags.enable_addons && (item.addons?.length ?? 0) > 0),
    [featureFlags.enable_portions, featureFlags.enable_addons]
  );

  const handleAddItem = useCallback(
    (item: MenuItem) => {
      if (!item.available) return;
      if (hasOptions(item)) {
        setCustomizing(item);
      } else {
        addToCart(item);
      }
      if (confirmedOrder) setConfirmedOrder(null);
    },
    [hasOptions, addToCart, confirmedOrder]
  );

  const handleCustomizeItem = useCallback(
    (item: MenuItem) => {
      setCustomizing(item);
      if (confirmedOrder) setConfirmedOrder(null);
    },
    [confirmedOrder]
  );

  const formatDisplayPrice = useCallback(
    (amount: number) => {
      const val = Math.round(amount);
      if (tenant.currency === 'PKR') return `Rs. ${val.toLocaleString()}`;
      return `${tenant.currency} ${val.toLocaleString()}`;
    },
    [tenant.currency]
  );

  const deliveryFee =
    orderMode === 'Delivery' && (tenant.deliveryFee ?? 0) > 0
      ? tenant.deliveryFee!
      : 0;
  const payableTotal = cartTotals.total + deliveryFee;

  const handlePlace = async () => {
    setFormError(null);
    const nextFieldErrors: CheckoutFieldErrors = {};

    if (isTableQrMode) {
      if (!selectedTable || !diningTables.includes(selectedTable)) {
        nextFieldErrors.table = 'Please select your table number.';
      }
    } else {
      if (!customerName.trim()) {
        nextFieldErrors.name = 'Please enter your full name.';
      }
      if (!customerPhone.trim()) {
        nextFieldErrors.phone = 'Please enter your mobile / WhatsApp number.';
      }
      if (orderMode === 'Delivery' && !deliveryAddress.trim()) {
        nextFieldErrors.address =
          'Please enter your complete delivery address or switch to Self Pickup.';
      }
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      const firstMsg =
        Object.values(nextFieldErrors)[0] || 'Please fill in all required fields.';
      setFormError(firstMsg);
      triggerToast('Missing Required Details', firstMsg, 'warning');
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    const totalFormatted = formatDisplayPrice(payableTotal);
    let capturedError: string | null = null;

    try {
      const resolvedOnlineMode =
        orderMode === 'Delivery' || orderMode === 'Takeaway'
          ? orderMode
          : onlineOrderMode;

      const receipt = await handlePlaceCustomerOrder({
        isTableQrMode,
        orderType: isTableQrMode ? 'Dine-In' : resolvedOnlineMode,
        customerPhone,
        deliveryAddress,
        keepCartOpenOnSuccess: true,
        onError: (msg) => {
          capturedError = msg;
        },
      });
      if (receipt) {
        persistTrackedOrder(receipt);
        setConfirmedOrder({
          orderCode: receipt.orderCode,
          totalFormatted,
          orderType: receipt.orderType,
          table: receipt.table,
        });
        setFormError(null);
      } else {
        setFormError(
          capturedError ||
            'Could not place your order right now. Please try again or call the restaurant.'
        );
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unexpected error while placing your order.';
      setFormError(message);
      triggerToast('Order Could Not Be Placed', message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (tenantLoading || (tenantSlug && knownTenant && tenant.id !== knownTenant.id)) {
    return (
      <div className="space-y-4">
        <SkeletonState variant="cards" count={6} />
      </div>
    );
  }

  if (tenantError) {
    return <ErrorState message={tenantError} onRetry={refetchTenants} />;
  }

  if (tenantSlug && !knownTenant) {
    return (
      <EmptyState
        icon={<Store className="w-6 h-6" />}
        title="Restaurant not found"
        description={`We couldn't find a menu for "${tenantSlug}". Please check the link or re-scan the QR code.`}
      />
    );
  }

  if (!tenant.isActive) {
    return (
      <EmptyState
        icon={<Store className="w-6 h-6" />}
        title={tenant.name}
        description="Online ordering is temporarily unavailable. Please contact our team."
      />
    );
  }

  if (menuLoading) {
    return <SkeletonState variant="cards" count={6} />;
  }

  if (menuError) {
    return <ErrorState message={menuError} onRetry={refetchMenu} />;
  }

  if (menu.length === 0) {
    return (
      <EmptyState
        icon={<Utensils className="w-6 h-6" />}
        title={`${tenant.name} — Menu Coming Soon`}
        description="This restaurant has not published any dishes yet. Please check back shortly."
      />
    );
  }

  const activeTheme = tenant.menuTheme || tenant.menu_theme || 'qsr';
  const headerSubline = [tenant.tagline, tenant.city].filter(Boolean).join(' • ');

  const sharedOrderPanelProps = {
    tenant,
    featureFlags,
    menu,
    orderMode,
    availableModes,
    onSelectOrderMode: handleSelectOrderMode,
    diningTables,
    selectedTable,
    onSelectTable: (tbl: string) => {
      setSelectedTable(tbl);
      if (fieldErrors.table) setFieldErrors((prev) => ({ ...prev, table: undefined }));
      if (formError) setFormError(null);
    },
    cart,
    cartTotals,
    deliveryFee,
    payableTotal,
    onUpdateCartQty: updateCartQty,
    customerName,
    onCustomerNameChange: (v: string) => {
      setCustomerName(v);
      if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }));
      if (formError) setFormError(null);
    },
    customerPhone,
    onCustomerPhoneChange: (v: string) => {
      setCustomerPhone(v);
      if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: undefined }));
      if (formError) setFormError(null);
    },
    deliveryAddress,
    onDeliveryAddressChange: (v: string) => {
      setDeliveryAddress(v);
      if (fieldErrors.address) setFieldErrors((prev) => ({ ...prev, address: undefined }));
      if (formError) setFormError(null);
    },
    kitchenNotes,
    onKitchenNotesChange: setKitchenNotes,
    getItemPrice,
    formatDisplayPrice,
    onPlaceOrder: handlePlace,
    isSubmitting,
    formError,
    fieldErrors,
    confirmedOrder,
    liveStatus: trackedOrder?.status ?? null,
    onReturnToMenu: () => {
      setConfirmedOrder(null);
      setFormError(null);
      setFieldErrors({});
      setIsCartOpen(false);
    },
  };

  return (
    <div className="space-y-3">
      {/* Slim Top Brand Header */}
      {standalone && (
        <header className="flex items-center justify-between gap-3 py-2.5 px-3.5 rounded-[14px] bg-white dark:bg-[#14201B] border border-[#DCE5DE] dark:border-[#25372E] shadow-card">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-[10px] bg-[#0E2F24] flex items-center justify-center text-white font-extrabold text-xs overflow-hidden shrink-0">
              {tenant.logoUrl && !logoFailed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={tenant.logoUrl}
                  alt={tenant.name}
                  width={36}
                  height={36}
                  decoding="async"
                  onError={() => setLogoFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                tenant.logoText
              )}
            </div>
            <div className="min-w-0 leading-tight">
              <h1 className="font-extrabold text-sm sm:text-base text-[#0E1F18] dark:text-[#F2F5F0] truncate">
                {tenant.name}
              </h1>
              {headerSubline && (
                <p className="text-[11px] text-[#64736B] dark:text-[#9AA89F] truncate mt-0.5">
                  {headerSubline}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isTableQrMode && selectedTable && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E6F1EB] border border-[#BBDDC8] text-[11px] font-bold text-[#0F6B4E]">
                <UtensilsCrossed className="w-3 h-3" />
                {selectedTable}
              </span>
            )}
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label="Open order panel"
              className="lg:hidden relative w-9 h-9 rounded-[10px] bg-[#E6F1EB] text-[#0F6B4E] border border-[#C5DDD1] flex items-center justify-center shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              {cartTotals.count > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0F6B4E] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {cartTotals.count}
                </span>
              )}
            </button>
          </div>
        </header>
      )}

      {/* 2-Column Desktop Layout: Menu (~70%) + Sticky Right Your Order Panel (~30%) */}
      <div className="flex flex-col lg:flex-row lg:items-start gap-4 pb-24 lg:pb-6">
        <div className="flex-1 min-w-0">
          <StorefrontThemeRouter
            activeTheme={activeTheme}
            tenant={tenant}
            featureFlags={featureFlags}
            menu={menu}
            filteredMenu={filteredMenu}
            categories={categories}
            categoryRecords={categoryRecords}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            isTableQrMode={isTableQrMode}
            orderMode={orderMode}
            availableModes={availableModes}
            onSelectOrderMode={handleSelectOrderMode}
            diningTables={diningTables}
            selectedTable={selectedTable}
            tables={tables}
            onSelectTable={setSelectedTable}
            onlineOrderMode={onlineOrderMode}
            onSelectOnlineOrderMode={(mode) => handleSelectOrderMode(mode)}
            cart={cart}
            cartTotals={cartTotals}
            onOpenCart={() => setIsCartOpen(true)}
            onAddItem={handleAddItem}
            onCustomizeItem={handleCustomizeItem}
            onUpdateItemQty={updateCartQty}
            hasOptions={hasOptions}
            getItemPrice={getItemPrice}
            formatDisplayPrice={formatDisplayPrice}
            standalone={standalone}
          />
        </div>

        <aside
          aria-label="Your Order"
          className="hidden lg:block w-[340px] xl:w-[380px] shrink-0 sticky top-4"
        >
          <StorefrontOrderPanel
            {...sharedOrderPanelProps}
            className="max-h-[calc(100vh-2rem)]"
          />
        </aside>
      </div>

      {/* Mobile Floating Sticky Bottom Bar */}
      {cartTotals.count > 0 && !isCartOpen && (
        <div className="lg:hidden fixed bottom-3 inset-x-3 z-40 safe-bottom">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="w-full h-12 px-4 rounded-full bg-[#0F6B4E] hover:bg-[#0B523B] text-white font-bold text-sm shadow-[0_12px_28px_rgba(15,107,78,0.38)] flex items-center justify-center gap-2 transition active:scale-[0.99] tabular-nums"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>
              View Order · {cartTotals.count} {cartTotals.count === 1 ? 'item' : 'items'} ·{' '}
              {formatDisplayPrice(payableTotal)}
            </span>
          </button>
        </div>
      )}

      {/* Mobile Slide-Up Drawer */}
      <StorefrontCartDrawer
        open={isCartOpen}
        onClose={() => {
          setIsCartOpen(false);
          setFormError(null);
        }}
        {...sharedOrderPanelProps}
      />

      {customizing && (
        <ItemCustomizerModal
          key={customizing.id}
          item={customizing}
          onClose={() => setCustomizing(null)}
        />
      )}

      {trackedOrder && (
        <OrderTrackerPill
          order={trackedOrder}
          onDismiss={() => persistTrackedOrder(null)}
          offsetAboveCartBar={cartTotals.count > 0 && !isCartOpen}
        />
      )}
    </div>
  );
}
