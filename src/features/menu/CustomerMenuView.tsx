'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Store, Utensils } from 'lucide-react';
import { useTenant } from '@/features/tenants';
import { useOrders, type Order, type PublicOrderReceipt } from '@/features/orders';
import { useMenu } from './MenuContext';
import { MenuItem } from './types';
import {
  ItemCustomizerModal,
  ItemCustomizer,
  OrderTrackerPill,
  StorefrontCartDrawer,
  StorefrontThemeRouter,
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
    tables,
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
  const [urlTableParam, setUrlTableParam] = useState<string | null>(
    initialTable || null
  );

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

  const isTableQrMode = Boolean(tenant.enableTableQr && urlTableParam);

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
    },
    [hasOptions, addToCart]
  );

  const formatDisplayPrice = useCallback(
    (amount: number) => {
      const val = Math.round(amount);
      if (tenant.currency === 'PKR') return `Rs. ${val.toLocaleString()}`;
      return `${tenant.currency} ${val.toLocaleString()}`;
    },
    [tenant.currency]
  );

  const handlePlace = async () => {
    if (!isTableQrMode) {
      if (!customerName.trim()) {
        triggerToast(
          'Customer Name Required',
          'Please enter your full name for your online order.',
          'warning'
        );
        return;
      }
      if (!customerPhone.trim()) {
        triggerToast(
          'Phone Number Required',
          'Please enter your mobile number so we can confirm your order.',
          'warning'
        );
        return;
      }
      if (onlineOrderMode === 'Delivery' && !deliveryAddress.trim()) {
        triggerToast(
          'Delivery Address Required',
          'Please enter your complete delivery address or switch to Pickup.',
          'warning'
        );
        return;
      }
    }

    const receipt = await handlePlaceCustomerOrder({
      isTableQrMode,
      orderType: isTableQrMode
        ? selectedTable === 'Takeaway'
          ? 'Takeaway'
          : 'Dine-In'
        : onlineOrderMode,
      customerPhone,
      deliveryAddress,
    });
    if (receipt) persistTrackedOrder(receipt);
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

  return (
    <div>
      <StorefrontThemeRouter
        activeTheme={activeTheme}
        tenant={tenant}
        featureFlags={featureFlags}
        menu={menu}
        filteredMenu={filteredMenu}
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        isTableQrMode={isTableQrMode}
        selectedTable={selectedTable}
        tables={tables}
        onSelectTable={setSelectedTable}
        onlineOrderMode={onlineOrderMode}
        onSelectOnlineOrderMode={setOnlineOrderMode}
        cart={cart}
        cartTotals={cartTotals}
        onOpenCart={() => setIsCartOpen(true)}
        onAddItem={handleAddItem}
        onCustomizeItem={(item: MenuItem) => setCustomizing(item)}
        onUpdateItemQty={updateCartQty}
        hasOptions={hasOptions}
        getItemPrice={getItemPrice}
        formatDisplayPrice={formatDisplayPrice}
        standalone={standalone}
      />

      <StorefrontCartDrawer
        open={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        tenant={tenant}
        isTableQrMode={isTableQrMode}
        selectedTable={selectedTable}
        onlineOrderMode={onlineOrderMode}
        onSelectOnlineOrderMode={setOnlineOrderMode}
        cart={cart}
        cartTotals={cartTotals}
        onUpdateCartQty={updateCartQty}
        customerName={customerName}
        onCustomerNameChange={setCustomerName}
        customerPhone={customerPhone}
        onCustomerPhoneChange={setCustomerPhone}
        deliveryAddress={deliveryAddress}
        onDeliveryAddressChange={setDeliveryAddress}
        kitchenNotes={kitchenNotes}
        onKitchenNotesChange={setKitchenNotes}
        getItemPrice={getItemPrice}
        formatDisplayPrice={formatDisplayPrice}
        onPlaceOrder={handlePlace}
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
        />
      )}
    </div>
  );
}
