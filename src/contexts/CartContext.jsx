/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';

const EMPTY_CART = { items: [], total: 0, itemCount: 0 };

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { api, isLoggedIn } = useAuth();
  const [cart, setCart] = useState({ ...EMPTY_CART });
  const [loading, setLoading] = useState(false);

  /**
   * Ensure every cart item has a populated `product` object.
   * Falls back to fetching the product individually if not already embedded.
   */
  const normalizeCartPayload = useCallback(
    async (payload) => {
      if (!payload) return null;
      const items = Array.isArray(payload?.items) ? payload.items : [];

      const normalizedItems = await Promise.all(
        items.map(async (item) => {
          const productId = item?.product?.id || item?.productId || item?.product?.productId || null;

          // Already has a product object or no id to resolve
          if (item?.product || !productId) return item;

          try {
            const productRes = await api.products.getById(productId);
            return { ...item, product: productRes?.data || null };
          } catch {
            return item;
          }
        }),
      );

      return { ...payload, items: normalizedItems };
    },
    [api],
  );

  /* ---- fetch cart from server ---- */
  const fetchCart = useCallback(async () => {
    if (!isLoggedIn) return;
    setLoading(true);
    try {
      const res = await api.cart.get();
      const normalized = await normalizeCartPayload(res.data || null);
      setCart(normalized || { ...EMPTY_CART });
    } catch {
      // Silently fail — cart may not exist yet
    } finally {
      setLoading(false);
    }
  }, [api, isLoggedIn, normalizeCartPayload]);

  /* ---- auto-fetch when logged in ---- */
  useEffect(() => {
    if (isLoggedIn) {
      fetchCart();
    } else {
      setCart({ ...EMPTY_CART });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn]);

  /* ---- cart mutations ---- */
  const addToCart = useCallback(
    async (productId, quantity = 1) => {
      setLoading(true);
      try {
        const res = await api.cart.addItem({
          productId: Number(productId),
          quantity: Number(quantity),
        });
        const normalized = await normalizeCartPayload(res.data || null);
        if (normalized) setCart(normalized);
        else await fetchCart();
        return res;
      } finally {
        setLoading(false);
      }
    },
    [api, normalizeCartPayload, fetchCart],
  );

  const updateItem = useCallback(
    async (productId, quantity) => {
      setLoading(true);
      try {
        const res = await api.cart.updateItem(productId, { quantity: Number(quantity) });
        const normalized = await normalizeCartPayload(res.data || null);
        if (normalized) setCart(normalized);
        else await fetchCart();
        return res;
      } finally {
        setLoading(false);
      }
    },
    [api, normalizeCartPayload, fetchCart],
  );

  const removeItem = useCallback(
    async (productId) => {
      setLoading(true);
      try {
        const res = await api.cart.removeItem(productId);
        const normalized = await normalizeCartPayload(res.data || null);
        if (normalized) setCart(normalized);
        else await fetchCart();
        return res;
      } finally {
        setLoading(false);
      }
    },
    [api, normalizeCartPayload, fetchCart],
  );

  const clearCart = useCallback(async () => {
    setLoading(true);
    try {
      await api.cart.clear();
      setCart({ ...EMPTY_CART });
    } finally {
      setLoading(false);
    }
  }, [api]);

  /* ---- derived values ---- */
  const cartCount = useMemo(() => {
    if (cart?.itemCount != null) return cart.itemCount;
    return (cart?.items || []).reduce((sum, item) => sum + (item?.quantity || 0), 0);
  }, [cart]);

  const cartTotal = useMemo(() => {
    if (cart?.total != null) return cart.total;
    return (cart?.items || []).reduce((sum, item) => {
      const price = item?.product?.discountPrice || item?.product?.price || 0;
      return sum + price * (item?.quantity || 0);
    }, 0);
  }, [cart]);

  /* ---- context value ---- */
  const value = useMemo(
    () => ({
      cart,
      cartCount,
      cartTotal,
      addToCart,
      updateItem,
      removeItem,
      clearCart,
      fetchCart,
      loading,
    }),
    [cart, cartCount, cartTotal, addToCart, updateItem, removeItem, clearCart, fetchCart, loading],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
}

export default CartContext;
