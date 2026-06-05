import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import useConfirm from '../hooks/useConfirm';
import PageHead from '../components/seo/PageHead';
import Button from '../components/ui/Button';
import { money, getRoleTokens, loadRazorpayScript } from '../utils/helpers';

export default function ProfilePage() {
  const { auth, updateProfile, changePassword, api } = useAuth();
  const { success, error, info } = useToast();
  const { confirm, ConfirmDialog } = useConfirm();

  const [profileForm, setProfileForm] = useState({
    name: auth.user?.name || '',
    phone: auth.user?.phone || '',
    address: auth.user?.address || '',
  });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  const fetchOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const res = await api.orders.listMine({ page: 0, size: 20 });
      setOrders(res.data?.content || []);
    } catch (err) {
      error(err.message || 'Failed to load orders.');
    } finally {
      setOrdersLoading(false);
    }
  }, [api.orders, error]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    try {
      await updateProfile(profileForm);
      success('Profile updated.');
    } catch (err) {
      error(err.message || 'Profile update failed.');
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordLoading(true);
    try {
      await changePassword(passwordForm);
      success('Password updated.');
      setPasswordForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      error(err.message || 'Password update failed.');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    const ok = await confirm({
      title: 'Cancel Order?',
      message: `Are you sure you want to cancel order #${orderId}?`,
      confirmText: 'Cancel Order',
    });
    if (!ok) return;

    try {
      await api.orders.cancel(orderId);
      success('Order cancelled.');
      fetchOrders();
    } catch (err) {
      error(err.message || 'Unable to cancel order.');
    }
  };

  const handlePayOrder = async (orderNumber) => {
    if (!orderNumber) return;

    try {
      info('Opening checkout interface...');
      const createRes = await api.payments.createOrder({ orderNumber });
      const paymentOrder = createRes.data || {};
      const razorpayOrderId = paymentOrder.razorpayOrderId || paymentOrder.orderId || paymentOrder.id || '';
      const razorpayKeyId = paymentOrder.keyId || paymentOrder.key || import.meta.env.VITE_RAZORPAY_KEY_ID || '';

      if (!razorpayOrderId || !razorpayKeyId) {
        error('Razorpay details missing in backend configuration.');
        return;
      }

      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        error('Razorpay SDK failed to load. Check your internet connection.');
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
            success('Payment verified successfully!');
            fetchOrders();
          } catch (err) {
            error(err.message || 'Payment verification failed.');
          }
        },
        modal: {
          ondismiss: () => info('Payment process closed.'),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      error(err.message || 'Unable to create payment order.');
    }
  };

  const firstName = auth.user?.name?.split(' ')?.[0] || 'Guest';
  const role = getRoleTokens(auth.user)[0] || 'GUEST';

  const completionFields = [
    auth.user?.name,
    auth.user?.email,
    profileForm.phone,
    profileForm.address,
  ];
  const profileCompletion = Math.min(
    100,
    completionFields.filter((val) => String(val || '').trim().length > 0).length * 25
  );

  return (
    <div className="profile-layout container section-spacing anim-fade-in">
      <PageHead title="My Profile" description="Manage your Shopyra user details, address books, account passwords, and trace order shipments." />
      
      <ConfirmDialog />

      <article className="profile-hero panel">
        <div className="profile-identity">
          <div className="profile-avatar rounded-full flex-center" aria-hidden="true" style={{ fontSize: '1.5rem', backgroundColor: 'var(--color-surface-2)', border: '1px solid var(--color-border)', width: '64px', height: '64px' }}>
            {firstName.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <p className="profile-kicker">WELCOME BACK,</p>
            <h3 style={{ margin: '0.2rem 0' }}>{auth.user?.name}</h3>
            <p className="muted" style={{ margin: 0 }}>{auth.user?.email} | Role: {role}</p>
          </div>
        </div>
        <div className="profile-stats">
          <div>
            <strong>{orders.length}</strong>
            <span>Orders Tracked</span>
          </div>
          <div>
            <strong>{orders.filter((o) => o.paid).length}</strong>
            <span>Paid Orders</span>
          </div>
        </div>
      </article>

      <article className="profile-highlights panel">
        <div className="profile-progress-head flex-between">
          <h3 style={{ margin: 0 }}>Profile Completion</h3>
          <strong>{profileCompletion}%</strong>
        </div>
        <div className="profile-progress-track" aria-hidden="true" style={{ background: 'var(--color-surface-2)', height: '6px', borderRadius: 'var(--radius-full)', margin: '12px 0', overflow: 'hidden' }}>
          <div className="profile-progress-fill" style={{ width: `${profileCompletion}%`, height: '100%', background: 'var(--color-brand-gradient)', transition: 'width 0.4s ease' }} />
        </div>
        <div className="profile-highlight-grid">
          <div>
            <p className="muted" style={{ margin: '0 0 4px' }}>Verified Address</p>
            <strong>{profileForm.address ? 'Yes' : 'No'}</strong>
          </div>
          <div>
            <p className="muted" style={{ margin: '0 0 4px' }}>Linked Mobile</p>
            <strong>{profileForm.phone ? 'Yes' : 'No'}</strong>
          </div>
          <div>
            <p className="muted" style={{ margin: '0 0 4px' }}>Security Status</p>
            <strong>2-Step Verified</strong>
          </div>
        </div>
      </article>

      <div className="dashboard-grid">
        <article className="panel profile-panel">
          <h3>Profile Settings</h3>
          <div className="profile-forms">
            <form className="stack-form" onSubmit={handleUpdateProfile}>
              <h4>Personal Details</h4>
              <div className="field">
                <label className="text-label">Display Name</label>
                <input
                  placeholder="Name"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm((prev) => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label className="text-label">Contact Number</label>
                <input
                  placeholder="Phone"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((prev) => ({ ...prev, phone: e.target.value }))}
                />
              </div>
              <div className="field">
                <label className="text-label">Shipping Address</label>
                <input
                  placeholder="Address"
                  value={profileForm.address}
                  onChange={(e) => setProfileForm((prev) => ({ ...prev, address: e.target.value }))}
                />
              </div>
              <Button type="submit" disabled={profileLoading}>{profileLoading ? 'Saving...' : 'Save Profile'}</Button>
            </form>

            <form className="stack-form" onSubmit={handlePasswordChange}>
              <h4>Security Controls</h4>
              <div className="field">
                <label className="text-label">Current Password</label>
                <input
                  type="password"
                  placeholder="Current password"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label className="text-label">New Password</label>
                <input
                  type="password"
                  placeholder="New password"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))}
                  required
                />
              </div>
              <Button type="submit" disabled={passwordLoading}>{passwordLoading ? 'Updating...' : 'Change Password'}</Button>
            </form>
          </div>
        </article>

        <article className="panel">
          <h3>Order History</h3>
          {ordersLoading && <p>Loading historical orders...</p>}
          {!ordersLoading && orders.length === 0 && (
            <p className="muted">You have not placed any orders yet. Visit the Shop to make your first purchase!</p>
          )}
          <div className="mini-list">
            {orders.map((order) => (
              <div key={order.id} className="mini-item glass-card" style={{ padding: '12px' }}>
                <div className="flex-between">
                  <div>
                    <strong>{order.orderNumber}</strong>
                    <p style={{ margin: '4px 0 0', fontSize: '0.875rem' }}>
                      Status: <span style={{ fontWeight: 'bold' }}>{order.status}</span> | INR {money(order.totalAmount)}
                    </p>
                    <p className="muted" style={{ margin: '4px 0 0', fontSize: '0.8rem' }}>
                      Payment: <span style={{ color: order.paid ? 'var(--color-success)' : 'var(--color-danger)', fontWeight: 'bold' }}>{order.paid ? 'PAID' : 'UNPAID'}</span>
                    </p>
                  </div>
                  <div className="mini-actions" style={{ flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                    {order.status === 'PENDING' && (
                      <button type="button" className="ghost" onClick={() => handleCancelOrder(order.id)} style={{ fontSize: '0.75rem', padding: '6px 10px', color: 'var(--color-danger)' }}>
                        Cancel Order
                      </button>
                    )}
                    {!order.paid && order.status !== 'CANCELLED' && (
                      <Button onClick={() => handlePayOrder(order.orderNumber)} style={{ fontSize: '0.75rem', padding: '6px 12px' }}>
                        Pay Now
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}
