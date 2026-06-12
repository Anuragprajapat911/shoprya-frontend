import { Suspense, lazy, useState, useEffect } from 'react';
import { Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { useCart } from './contexts/CartContext';
import { useTheme } from './contexts/ThemeContext';
import { useToast } from './contexts/ToastContext';
import useConfirm from './hooks/useConfirm';
import Navbar from './components/layout/Navbar';
import ProtectedRoute from './components/layout/ProtectedRoute';
import Skeleton from './components/ui/Skeleton';
import { money } from './utils/helpers';
import './App.css';

// Lazy load page components
const HomePage = lazy(() => import('./pages/HomePage'));
const ShopPage = lazy(() => import('./pages/ShopPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ProductDetailsPage = lazy(() => import('./pages/ProductDetailsPage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const CartPage = lazy(() => import('./pages/CartPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));

function App() {
  const { auth, isLoggedIn, isAdmin, logout } = useAuth();
  const { cart, cartCount, cartTotal } = useCart();
  const { theme, toggleTheme } = useTheme();
  const { toasts, dismiss, success } = useToast();
  const { confirm, ConfirmDialog } = useConfirm();
  const navigate = useNavigate();

  const [isScrolled, setIsScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/shop?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const handleLogout = async () => {
    const ok = await confirm({
      title: 'Confirm Logout',
      message: 'Are you sure you want to sign out of your Shopyra account?',
      confirmText: 'Logout',
    });
    if (!ok) return;

    logout();
    success('Logged out successfully.');
    navigate('/shop');
  };

  const firstName = auth.user?.name?.split(' ')?.[0] || 'Guest';

  return (
    <div className="app">
      <ConfirmDialog />

      {/* Floating Notifications Tray */}
      <div
        className="toast-container"
        style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: 1500,
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          maxWidth: '360px',
          width: 'calc(100% - 40px)',
        }}
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`toast ${toast.type} anim-slide-in-right`}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              boxShadow: 'var(--shadow-md)',
              borderRadius: 'var(--radius-md)',
              padding: '12px 16px',
              border: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-surface-elevated)',
              backdropFilter: 'var(--glass-blur)',
            }}
          >
            <span style={{ fontSize: '0.9rem', color: 'var(--color-text)' }}>{toast.message}</span>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--color-text-secondary)',
                cursor: 'pointer',
                fontSize: '1.25rem',
                lineHeight: 1,
                padding: '0 0 0 12px',
                fontWeight: 'bold',
              }}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
        ))}
      </div>

      <header className={`header ${isScrolled ? 'header--scrolled' : ''}`}>
        <div className="announcement-bar">FREE SHIPPING ON ORDERS ABOVE INR 1499</div>
        <div className="header-top">
          <button
            type="button"
            className="mobile-menu-toggle"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Open navigation menu"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <Link to="/" className="brand-wrap" style={{ textDecoration: 'none', color: 'inherit' }}>
            <img className="brand-icon" src="/favicon.svg" alt="Shopyra" />
            <div className="brand-text-wrap">
              <p className="brand-name">S H O P Y R A</p>
              <p className="brand-sub">CONTEMPORARY FASHION HOUSE</p>
            </div>
          </Link>

          <form onSubmit={handleSearchSubmit} className="header-search-form">
            <div className="search-input-wrap">
              <input
                type="search"
                placeholder="Search garments..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="header-search-input"
                aria-label="Global search"
              />
              <svg
                className="search-icon"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
          </form>

          <div className="header-top-right">
            <p className="ui-version-badge">SHOPYRA LUXE EDIT</p>
            <p className="header-user-chip">{isLoggedIn ? `Welcome, ${firstName}` : 'Guest'}</p>
          </div>
        </div>
        
        <div className="header-main">
          <Navbar isLoggedIn={isLoggedIn} isAdmin={isAdmin} />
          
          <div className="header-actions">
            {/* Theme Toggle Icon Button */}
            <button
              type="button"
              className="nav-btn ghost theme-toggle-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? (
                <svg className="theme-toggle-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
              ) : (
                <svg className="theme-toggle-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>

            {/* Hover Shopping Bag Preview */}
            <div className="header-bag-btn-wrap">
              <Link to="/cart" className="nav-btn ghost header-bag-btn">
                <svg className="header-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
                <span className="bag-btn-text">Bag</span>
                {cartCount > 0 && <span className="bag-badge">{cartCount}</span>}
              </Link>
              <div className="header-bag-preview">
                {cart?.items && cart.items.length > 0 ? (
                  <>
                    <div className="mini-list" style={{ maxHeight: '240px', overflowY: 'auto', gap: '12px' }}>
                      {cart.items.slice(0, 3).map((item) => {
                        const displayProduct = item.product || { name: item.productName || `Item #${item.productId}` };
                        const imgUrl = displayProduct.imageUrl || displayProduct.images?.[0] || 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=100&q=80';
                        return (
                          <div key={item.id} style={{ display: 'flex', gap: '10px', alignItems: 'center', fontSize: '0.85rem' }}>
                            <img src={imgUrl} alt="" style={{ width: '36px', height: '46px', objectFit: 'cover', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)' }} />
                            <div style={{ flex: 1, overflow: 'hidden' }}>
                              <p style={{ margin: 0, fontWeight: 'bold' }} className="truncate">{displayProduct.name}</p>
                              <p style={{ margin: 0, color: 'var(--color-text-secondary)', fontSize: '0.75rem' }}>Qty: {item.quantity} | INR {money(item.subtotal)}</p>
                            </div>
                          </div>
                        );
                      })}
                      {cart.items.length > 3 && (
                        <p style={{ margin: '4px 0 0', fontSize: '0.75rem', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
                          + {cart.items.length - 3} more items in bag
                        </p>
                      )}
                    </div>
                    <hr className="divider" style={{ margin: '8px 0' }} />
                    <div className="flex-between" style={{ fontSize: '0.875rem' }}>
                      <span className="muted">Subtotal</span>
                      <strong>INR {money(cartTotal)}</strong>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                      <Link to="/cart" className="btn btn--outline" style={{ flex: 1, padding: '6px 10px', fontSize: '0.75rem', textTransform: 'uppercase', textAlign: 'center', background: 'transparent', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-full)' }}>Bag</Link>
                      <Link to="/checkout" className="btn btn--accent" style={{ flex: 1, padding: '6px 10px', fontSize: '0.75rem', textTransform: 'uppercase', textAlign: 'center', borderRadius: 'var(--radius-full)' }}>Checkout</Link>
                    </div>
                  </>
                ) : (
                  <p className="muted" style={{ margin: 0, fontSize: '0.85rem', textAlign: 'center' }}>Your bag is empty.</p>
                )}
              </div>
            </div>

            {/* Consolidated User Profile Dropdown */}
            <div className="header-user-dropdown-wrap">
              {isLoggedIn ? (
                <button type="button" className="nav-btn ghost header-user-btn">
                  <svg className="header-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span className="user-btn-text">{firstName}</span>
                </button>
              ) : (
                <Link to="/auth/login" className="nav-btn ghost header-user-btn">
                  <svg className="header-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span className="user-btn-text">Sign In</span>
                </Link>
              )}
              {isLoggedIn && (
                <div className="header-user-dropdown-card">
                  <div className="dropdown-user-info">
                    <p className="dropdown-greet">Welcome,</p>
                    <p className="dropdown-name">{auth.user?.name || 'User'}</p>
                    <p className="dropdown-email">{auth.user?.email}</p>
                  </div>
                  <hr className="divider" />
                  <div className="dropdown-links">
                    <Link to="/profile" className="dropdown-link">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                      My Profile
                    </Link>
                    {isAdmin && (
                      <Link to="/admin" className="dropdown-link admin-link">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 17V7h6" /></svg>
                        Admin Studio
                      </Link>
                    )}
                    <Link to="/cart" className="dropdown-link">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
                      My Bag ({cartCount})
                    </Link>
                  </div>
                  <hr className="divider" />
                  <button type="button" className="btn btn--outline logout-btn" onClick={handleLogout}>
                    Logout
                  </button>
                </div>
              )}
            </div>

          </div>
        </div>
      </header>

      {/* Slide-out Responsive Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="mobile-nav-backdrop" onClick={() => setIsMobileMenuOpen(false)}>
          <div className="mobile-nav-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <p className="drawer-title">S H O P Y R A</p>
              <button type="button" className="drawer-close-btn" onClick={() => setIsMobileMenuOpen(false)} aria-label="Close menu">
                ×
              </button>
            </div>
            <div className="drawer-body">
              <form
                onSubmit={(e) => {
                  handleSearchSubmit(e);
                  setIsMobileMenuOpen(false);
                }}
                className="mobile-search-form"
                style={{ marginBottom: '20px' }}
              >
                <div className="search-input-wrap" style={{ position: 'relative' }}>
                  <input
                    type="search"
                    placeholder="Search garments..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="header-search-input"
                    style={{
                      width: '100%',
                      padding: '10px 12px 10px 36px',
                      borderRadius: 'var(--radius-full)',
                      border: '1px solid var(--color-border)',
                      background: 'var(--color-surface)',
                      color: 'var(--color-text)',
                    }}
                    aria-label="Mobile search"
                  />
                  <svg
                    style={{
                      position: 'absolute',
                      left: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      opacity: 0.6,
                    }}
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </div>
              </form>
              <nav className="drawer-links">
                <Link to="/shop" className="drawer-link" onClick={() => setIsMobileMenuOpen(false)}>Shop Collection</Link>
                <Link to="/about" className="drawer-link" onClick={() => setIsMobileMenuOpen(false)}>Our Story</Link>
                {isLoggedIn && (
                  <>
                    <Link to="/profile" className="drawer-link" onClick={() => setIsMobileMenuOpen(false)}>My Profile</Link>
                    {isAdmin && (
                      <Link to="/admin" className="drawer-link admin-link" onClick={() => setIsMobileMenuOpen(false)}>Admin Console</Link>
                    )}
                  </>
                )}
                <Link to="/cart" className="drawer-link" onClick={() => setIsMobileMenuOpen(false)}>Shopping Bag ({cartCount})</Link>
              </nav>
              <div className="drawer-footer">
                {isLoggedIn ? (
                  <div className="drawer-user-info">
                    <p className="muted">Logged in as</p>
                    <p className="user-name">{auth.user?.name}</p>
                    <button type="button" className="btn btn--outline" style={{ marginTop: '12px', width: '100%', borderRadius: 'var(--radius-full)' }} onClick={() => { setIsMobileMenuOpen(false); handleLogout(); }}>
                      Logout
                    </button>
                  </div>
                ) : (
                  <Link to="/auth/login" className="btn btn--accent" style={{ width: '100%', textAlign: 'center', display: 'block', padding: '10px', borderRadius: 'var(--radius-full)' }} onClick={() => setIsMobileMenuOpen(false)}>
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Pages Outlet */}
      <main style={{ minHeight: '65vh' }}>
        <Suspense fallback={
          <section className="panel" style={{ padding: '3rem', display: 'flex', justifyContent: 'center' }}>
            <Skeleton className="page-skeleton" style={{ height: '200px', width: '100%' }} />
          </section>
        }>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/product/:id" element={<ProductDetailsPage />} />
            
            {/* Auth Layout Routing */}
            <Route path="/auth" element={<Navigate to="/auth/login" replace />} />
            <Route path="/auth/login" element={<AuthPage />} />
            <Route path="/auth/register" element={<AuthPage />} />
            <Route path="/auth/reset-password" element={<AuthPage />} />
            
            {/* Authenticated User Routes */}
            <Route element={<ProtectedRoute requireAdmin={false} />}>
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
            </Route>

            {/* Admin Routes */}
            <Route element={<ProtectedRoute requireAdmin={true} />}>
              <Route path="/admin" element={<AdminPage />} />
            </Route>

            {/* Wildcard Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>

      <footer className="site-footer">
        <div className="site-footer-grid">
          <div>
            <h4>Shop</h4>
            <Link to="/shop">New Arrivals</Link>
            <Link to="/shop">Women</Link>
            <Link to="/shop">Men</Link>
            <Link to="/shop">Accessories</Link>
          </div>
          <div>
            <h4>Support</h4>
            <a href="#!">Help Center</a>
            <a href="#!">Shipping</a>
            <a href="#!">Returns</a>
            <a href="#!">Track Order</a>
          </div>
          <div>
            <h4>Company</h4>
            <Link to="/about">About Us</Link>
            <a href="#!">Contact</a>
            <a href="#!">Careers</a>
            <a href="#!">Privacy</a>
          </div>
          <div>
            <h4>SHOPYRA</h4>
            <p className="muted" style={{ fontSize: '0.9rem', lineHeight: 1.5 }}>Modern fashion essentials with an elevated liquid-glass shopping experience.</p>
          </div>
        </div>
        <p className="site-footer-copy">© 2026 Shopyra. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default App;
