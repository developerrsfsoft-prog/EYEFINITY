import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState({
    items: [],
    itemCount: 0,
    subtotal_cad: 0,
    shipping_cad: 0,
    free_shipping_threshold_cad: 120,
    tax_cad: 0,
    total_cad: 0,
  });
  const [wishlist, setWishlist] = useState({ items: [], productIds: [] });
  const [settings, setSettings] = useState({
    brand_name: 'EYEFINITY',
    currency_code: 'CAD',
    currency_symbol: 'C$',
    whatsapp_number: '',
    whatsapp_default_message:
      'Hello EYEFINITY, I would like assistance choosing frames or prescription lenses.',
    free_shipping_threshold_cad: 120,
    submit_prescription_later_enabled: true,
    payment_gateway_enabled: false,
    placeholder_pricing_notice:
      'Estimated placeholder pricing shown for configuration preview until commercial pricing is finalized by EYEFINITY.',
  });
  const [bagOpen, setBagOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const [meRes, cartRes, wlRes, setRes] = await Promise.all([
        apiRequest('/api/auth/me'),
        apiRequest('/api/cart'),
        apiRequest('/api/wishlist'),
        apiRequest('/api/public/settings'),
      ]);
      setUser(meRes.user || null);
      setCart(cartRes);
      setWishlist(wlRes);
      if (setRes.settings) setSettings((prev) => ({ ...prev, ...setRes.settings }));
    } catch (err) {
      console.error('Bootstrap error:', err);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const refreshCart = useCallback(async () => {
    const data = await apiRequest('/api/cart');
    setCart(data);
    return data;
  }, []);

  const refreshSettings = useCallback(async () => {
    const data = await apiRequest('/api/public/settings', { bypassCache: true });
    if (data.settings) setSettings((prev) => ({ ...prev, ...data.settings }));
  }, []);

  const addToCart = useCallback(
    async (payload, { openDrawer = true } = {}) => {
      const updated = await apiRequest('/api/cart/items', {
        method: 'POST',
        body: payload,
      });
      setCart(updated);
      if (openDrawer) setBagOpen(true);
      notify('Added to your EYEFINITY bag.');
      return updated;
    },
    [notify]
  );

  const updateCartItemQty = useCallback(async (itemId, quantity) => {
    const updated = await apiRequest(`/api/cart/items/${itemId}`, {
      method: 'PATCH',
      body: { quantity },
    });
    setCart(updated);
    return updated;
  }, []);

  const removeCartItem = useCallback(
    async (itemId) => {
      const updated = await apiRequest(`/api/cart/items/${itemId}`, {
        method: 'DELETE',
      });
      setCart(updated);
      notify('Removed item from bag.');
      return updated;
    },
    [notify]
  );

  const toggleWishlist = useCallback(
    async (productId) => {
      const res = await apiRequest('/api/wishlist/toggle', {
        method: 'POST',
        body: { product_id: productId },
      });
      setWishlist({ items: res.items, productIds: res.productIds });
      notify(res.action === 'added' ? 'Saved to wishlist.' : 'Removed from wishlist.');
      return res;
    },
    [notify]
  );

  const login = useCallback(
    async (email, password) => {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      setUser(res.user);
      await refreshCart();
      const wl = await apiRequest('/api/wishlist');
      setWishlist(wl);
      notify('Signed in successfully.');
      return res.user;
    },
    [notify, refreshCart]
  );

  const register = useCallback(
    async (payload) => {
      const res = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: payload,
      });
      setUser(res.user);
      await refreshCart();
      notify('Welcome to EYEFINITY.');
      return res.user;
    },
    [notify, refreshCart]
  );

  const logout = useCallback(async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' });
    setUser(null);
    await refreshCart();
    const wl = await apiRequest('/api/wishlist');
    setWishlist(wl);
    notify('Signed out.');
  }, [notify, refreshCart]);

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        authLoading,
        cart,
        refreshCart,
        addToCart,
        updateCartItemQty,
        removeCartItem,
        wishlist,
        toggleWishlist,
        settings,
        refreshSettings,
        bagOpen,
        setBagOpen,
        quickViewProduct,
        setQuickViewProduct,
        notify,
        login,
        register,
        logout,
      }}
    >
      {children}
      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className="toast-item">
              {t.message}
            </div>
          ))}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
