import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import PageHead from '../components/seo/PageHead';
import Button from '../components/ui/Button';
import { money, loadRazorpayScript } from '../utils/helpers';

export default function CheckoutPage() {
  const { cart, cartTotal, fetchCart } = useCart();
  const { auth, api } = useAuth();
  const { success, error, info } = useToast();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState(auth.user?.address || '');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!cart?.items || cart.items.length === 0) {
      navigate('/cart');
    }
  }, [cart, navigate]);

  const placeOrder = async (shippingAddressVal) => {
    const res = await api.orders.create({ shippingAddress: shippingAddressVal });
    await Promise.all([fetchCart()]); // Reload cart since order is placed
    return res.data;
  };

  const handlePlaceOrderOnly = async (e) => {
    e.preventDefault();
    if (!shippingAddress.trim()) {
      error('Please enter a valid shipping address.');
      return;
    }

    setLoading(true);
    try {
      const order = await placeOrder(shippingAddress);
      success(`Order ${order.orderNumber} placed successfully!`);
      navigate('/profile');
    } catch (err) {
      error(err.message || 'Failed to place order.');
    } finally {
      setLoading(false);
    }
  };

  const handlePlaceOrderAndPay = async (e) => {
    e.preventDefault();
    if (!shippingAddress.trim()) {
      error('Please enter a valid shipping address.');
      return;
    }

    setLoading(true);
    try {
      info('Creating order...');
      const order = await placeOrder(shippingAddress);
      const orderNumber = order.orderNumber;

      info('Initiating Razorpay checkout...');
      const createRes = await api.payments.createOrder({ orderNumber });
      const paymentOrder = createRes.data || {};
      const razorpayOrderId = paymentOrder.razorpayOrderId || paymentOrder.orderId || paymentOrder.id || '';
      const razorpayKeyId = paymentOrder.keyId || paymentOrder.key || import.meta.env.VITE_RAZORPAY_KEY_ID || '';

      if (!razorpayOrderId || !razorpayKeyId) {
        error('Razorpay keys missing from backend response. Order saved as unpaid.');
        navigate('/profile');
        return;
      }

      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        error('Razorpay SDK failed to load. Order saved as unpaid.');
        navigate('/profile');
        return;
      }

      const options = {
        key: razorpayKeyId,
        currency: paymentOrder.currency || 'INR',
        name: 'Shopyra Store',
        description: `Order ${orderNumber}`,
        order_id: razorpayOrderId,
        prefill: {
          name: auth.user?.name || '',
          email: auth.user?.email || '',
          contact: auth.user?.phone || '',
        },
        theme: { color: '#087dd8' },
        handler: async (response) => {
          try {
            await api.payments.verify({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            success('Payment successful and verified!');
            navigate('/profile');
          } catch (err) {
            error(err.message || 'Payment verification failed. Check order history to retry.');
            navigate('/profile');
          }
        },
        modal: {
          ondismiss: () => {
            info('Checkout window closed. You can pay later in your Profile.');
            navigate('/profile');
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      error(err.message || 'Unable to complete checkout.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container section-spacing anim-fade-in">
      <PageHead title="Checkout" description="Complete your order by entering a delivery address and making payment." />
      
      <div className="section-header">
        <h2 className="section-title">Order Checkout</h2>
        <p className="section-subtitle">Confirm details to place your order</p>
      </div>

      <div className="shop-layout" style={{ gridTemplateColumns: '1fr 380px' }}>
        <form className="panel flex-col gap-6">
          <h3 style={{ margin: 0 }}>Shipping Details</h3>
          <div className="field">
            <label className="text-label" htmlFor="checkout-address">Delivery Address</label>
            <textarea
              id="checkout-address"
              placeholder="Enter full shipping address, pincode and landmark details"
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              rows="4"
              required
              disabled={loading}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Button
              type="button"
              variant="ghost"
              onClick={handlePlaceOrderOnly}
              disabled={loading || !shippingAddress.trim()}
              style={{ flex: 1 }}
            >
              {loading ? 'Processing...' : 'Place Order (Pay Later)'}
            </Button>
            <Button
              type="submit"
              onClick={handlePlaceOrderAndPay}
              disabled={loading || !shippingAddress.trim()}
              style={{ flex: 1 }}
            >
              {loading ? 'Processing...' : 'Place Order & Pay Now'}
            </Button>
          </div>
        </form>

        <aside className="panel flex-col gap-6" style={{ height: 'fit-content' }}>
          <h3 style={{ margin: 0, paddingBottom: '10px', borderBottom: '1px solid var(--color-border)' }}>Order Summary</h3>
          
          <div className="flex-col gap-3">
            <span className="text-label">Items in order</span>
            <div className="mini-list" style={{ maxHeight: '200px', overflowY: 'auto', gap: '8px' }}>
              {cart?.items?.map((item) => (
                <div key={item.id} className="flex-between" style={{ fontSize: '0.875rem' }}>
                  <span className="truncate" style={{ maxWidth: '200px' }}>
                    {item.product?.name || `Product #${item.productId}`} x {item.quantity}
                  </span>
                  <span>INR {money(item.subtotal)}</span>
                </div>
              ))}
            </div>
          </div>

          <hr className="divider" style={{ margin: 0 }} />

          <div className="flex-col gap-3">
            <div className="flex-between">
              <span className="muted">Subtotal</span>
              <strong>INR {money(cartTotal)}</strong>
            </div>
            <div className="flex-between">
              <span className="muted">Shipping</span>
              <span>FREE</span>
            </div>
          </div>

          <hr className="divider" style={{ margin: 0 }} />

          <div className="flex-between" style={{ fontSize: '1.25rem' }}>
            <strong>Total Amount</strong>
            <strong>INR {money(cartTotal)}</strong>
          </div>
        </aside>
      </div>
    </div>
  );
}
