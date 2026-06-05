import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import useConfirm from '../hooks/useConfirm';
import PageHead from '../components/seo/PageHead';
import Button from '../components/ui/Button';
import { money } from '../utils/helpers';

export default function CartPage() {
  const { cart, cartCount, cartTotal, updateItem, removeItem, clearCart } = useCart();
  const { isLoggedIn } = useAuth();
  const { success, error } = useToast();
  const { confirm, ConfirmDialog } = useConfirm();
  const navigate = useNavigate();

  const handleUpdateQty = async (productId, quantityVal) => {
    const qty = Number(quantityVal);
    if (Number.isNaN(qty) || qty < 1) return;
    try {
      await updateItem(productId, qty);
      success('Cart updated.');
    } catch (err) {
      error(err.message || 'Failed to update quantity.');
    }
  };

  const handleRemoveItem = async (productId, title) => {
    const ok = await confirm({
      title: 'Remove Item?',
      message: `Are you sure you want to remove ${title || 'this item'} from your bag?`,
      confirmText: 'Remove',
    });
    if (!ok) return;
    try {
      await removeItem(productId);
      success('Item removed.');
    } catch (err) {
      error(err.message || 'Failed to remove item.');
    }
  };

  const handleClearBag = async () => {
    const ok = await confirm({
      title: 'Clear Bag?',
      message: 'Are you sure you want to remove all items from your bag?',
      confirmText: 'Clear Bag',
    });
    if (!ok) return;
    try {
      await clearCart();
      success('Bag cleared.');
    } catch (err) {
      error(err.message || 'Failed to clear bag.');
    }
  };

  const handleCheckout = () => {
    if (!isLoggedIn) {
      navigate('/auth/login', { state: { from: { pathname: '/checkout' } } });
    } else {
      navigate('/checkout');
    }
  };

  return (
    <div className="container section-spacing anim-fade-in">
      <PageHead title="Shopping Bag" description="Review items in your Shopyra shopping bag before completing checkout." />
      <ConfirmDialog />

      <div className="section-header">
        <h2 className="section-title">Your Shopping Bag</h2>
        <p className="section-subtitle">
          {cartCount === 0 ? 'Your bag is empty.' : `You have ${cartCount} ${cartCount === 1 ? 'item' : 'items'} in your bag.`}
        </p>
      </div>

      {cartCount === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem 1.5rem', background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)' }}>
          <p className="muted" style={{ fontSize: '1.125rem', marginBottom: '1.5rem' }}>No products in your bag yet. Add from our collections and they will appear here.</p>
          <Link to="/shop" className="btn btn--accent">Shop Collections</Link>
        </div>
      ) : (
        <div className="shop-layout" style={{ gridTemplateColumns: '1fr 360px' }}>
          {/* Cart Items List */}
          <div className="flex-col gap-4">
            <div className="flex-between" style={{ paddingBottom: '10px', borderBottom: '1px solid var(--color-border)' }}>
              <span className="text-label">Items</span>
              <button type="button" onClick={handleClearBag} style={{ background: 'transparent', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontWeight: 'bold' }}>
                Clear Bag
              </button>
            </div>
            
            <div className="flex-col gap-4">
              {cart.items.map((item) => {
                const displayProduct = item.product || {
                  id: item.productId,
                  name: item.productName || item.name || `Product #${item.productId}`,
                  imageUrl: item.imageUrl || `https://picsum.photos/seed/shopyra-bag-${item.productId}/400/500`,
                };
                const imgUrl = displayProduct.imageUrl || displayProduct.images?.[0] || `https://picsum.photos/seed/shopyra-bag-${displayProduct.id}/400/500`;

                return (
                  <article key={item.id} className="glass-card" style={{ display: 'flex', gap: '16px', padding: '16px', borderRadius: 'var(--radius-md)' }}>
                    <img
                      src={imgUrl}
                      alt={displayProduct.name}
                      style={{ width: '80px', height: '106px', objectFit: 'cover', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)' }}
                      loading="lazy"
                    />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <h4 style={{ margin: '0 0 4px', fontSize: '1.1rem' }}>{displayProduct.name}</h4>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                          Price: INR {money(displayProduct.discountPrice || displayProduct.price)}
                        </p>
                      </div>
                      <div className="flex-between" style={{ flexWrap: 'wrap', gap: '10px', marginTop: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className="text-label" style={{ fontSize: '0.7rem' }}>Qty:</span>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => handleUpdateQty(displayProduct.id, e.target.value)}
                            style={{ width: '64px', padding: '4px 6px', textAlign: 'center' }}
                            aria-label="Quantity input"
                          />
                        </div>
                        <strong style={{ fontSize: '1rem' }}>Subtotal: INR {money(item.subtotal)}</strong>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(displayProduct.id, displayProduct.name)}
                          style={{ background: 'transparent', border: 'none', color: 'var(--color-text-secondary)', cursor: 'pointer', fontSize: '0.875rem' }}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Cart Summary Card */}
          <aside className="panel flex-col gap-6" style={{ position: 'sticky', top: '106px' }}>
            <h3 style={{ margin: 0, paddingBottom: '10px', borderBottom: '1px solid var(--color-border)' }}>Order Summary</h3>
            
            <div className="flex-col gap-3">
              <div className="flex-between">
                <span className="muted">Subtotal</span>
                <strong>INR {money(cartTotal)}</strong>
              </div>
              <div className="flex-between">
                <span className="muted">Shipping</span>
                <span>{cartTotal >= 1499 ? 'FREE' : 'Calculated at next step'}</span>
              </div>
              {cartTotal < 1499 && (
                <div style={{ fontSize: '0.75rem', background: 'var(--color-surface-2)', padding: '8px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)' }}>
                  <p style={{ margin: 0 }}>Add <strong>INR {money(1499 - cartTotal)}</strong> more for <strong>FREE SHIPPING</strong>.</p>
                </div>
              )}
            </div>

            <hr className="divider" style={{ margin: 0 }} />

            <div className="flex-between" style={{ fontSize: '1.2rem' }}>
              <strong>Total</strong>
              <strong>INR {money(cartTotal)}</strong>
            </div>

            <Button onClick={handleCheckout} style={{ padding: '14px 20px', fontSize: '1rem' }}>
              {isLoggedIn ? 'Proceed to Checkout' : 'Login to Checkout'}
            </Button>
            
            <Link to="/shop" style={{ textAlign: 'center', fontSize: '0.875rem', fontWeight: 500 }}>
              ← Continue Shopping
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
