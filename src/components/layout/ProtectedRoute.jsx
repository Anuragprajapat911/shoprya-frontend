import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export default function ProtectedRoute({ requireAdmin = false }) {
  const { isLoggedIn, isAdmin, loading } = useAuth();
  const location = useLocation();

  /* Show nothing while auth state is still initialising */
  if (loading) {
    return (
      <div className="protected-route-loading" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <p style={{ opacity: 0.6, fontSize: '0.95rem' }}>Checking access…</p>
      </div>
    );
  }

  /* Not logged in → redirect to login, remembering where they came from */
  if (!isLoggedIn) {
    return <Navigate to="/auth/login" state={{ from: location }} replace />;
  }

  /* Logged in but not admin on an admin route */
  if (requireAdmin && !isAdmin) {
    return (
      <div
        className="access-denied"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '60vh',
          gap: '1rem',
          textAlign: 'center',
          padding: '2rem',
        }}
      >
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.5 }}>
          <circle cx="12" cy="12" r="10" />
          <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
        </svg>
        <h2 style={{ margin: 0, fontSize: '1.5rem' }}>Access Denied</h2>
        <p style={{ margin: 0, opacity: 0.7, maxWidth: '28rem' }}>
          You do not have permission to access this page. Please contact an administrator if you believe this is an error.
        </p>
        <a href="/" style={{ color: 'var(--color-brand, #087dd8)', textDecoration: 'none', fontWeight: 500 }}>
          ← Back to Home
        </a>
      </div>
    );
  }

  /* Authorised */
  return <Outlet />;
}
