import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import PageHead from '../components/seo/PageHead';
import Button from '../components/ui/Button';

export default function AuthPage() {
  const { login, register, forgotPassword, resetPassword } = useAuth();
  const { success, error, info } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/shop';

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ name: '', email: '', password: '', phone: '', address: '' });
  const [forgotForm, setForgotForm] = useState({ email: '' });
  const [resetForm, setResetForm] = useState({ token: '', newPassword: '' });

  const [authLoading, setAuthLoading] = useState(false);

  const runAuth = async (task, successMsg) => {
    setAuthLoading(true);
    try {
      const result = await task();
      success(successMsg || 'Action completed successfully.');
      return result;
    } catch (err) {
      error(err.message || 'Something went wrong.');
      throw err;
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    await runAuth(() => login(loginForm), 'Signed in successfully.');
    navigate(from, { replace: true });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    await runAuth(() => register(registerForm), 'Account created successfully.');
    navigate(from, { replace: true });
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    const res = await runAuth(() => forgotPassword(forgotForm), 'If this email exists, a reset token was sent.');
    if (res?.extractedToken) {
      setResetForm((prev) => ({ ...prev, token: res.extractedToken }));
      info(`Reset token received: ${res.extractedToken}`, 8000);
    } else {
      info('No token in API response. Please check backend config or email server.');
    }
    setForgotForm({ email: '' });
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    await runAuth(() => resetPassword(resetForm), 'Password reset successful. Please sign in.');
    setResetForm({ token: '', newPassword: '' });
    setLoginForm((prev) => ({ ...prev, password: '' }));
  };

  return (
    <div className="container section-spacing anim-fade-in">
      <PageHead title="Account Authentication" description="Login or register an account with Shopyra. Manage your orders, settings, and checkout items." />
      
      {authLoading && (
        <div style={{ textAlign: 'center', marginBottom: '1.5rem', padding: '0.75rem', borderRadius: 'var(--radius-sm)', background: 'var(--color-surface-2)', border: '1px solid var(--color-border)' }}>
          <p style={{ margin: 0, fontWeight: 'bold', animation: 'pulse 1.5s infinite' }}>Processing authentication request...</p>
        </div>
      )}

      <div className="auth-grid">
        <form className="panel" onSubmit={handleLogin}>
          <h3>Welcome Back</h3>
          <div className="field">
            <input
              type="email"
              placeholder="Email"
              value={loginForm.email}
              onChange={(e) => setLoginForm((prev) => ({ ...prev, email: e.target.value }))}
              required
              aria-label="Login email"
            />
          </div>
          <div className="field">
            <input
              type="password"
              placeholder="Password"
              value={loginForm.password}
              onChange={(e) => setLoginForm((prev) => ({ ...prev, password: e.target.value }))}
              required
              aria-label="Login password"
            />
          </div>
          <Button type="submit" disabled={authLoading}>Login</Button>
        </form>

        <form className="panel" onSubmit={handleRegister}>
          <h3>Create Your Account</h3>
          <div className="field">
            <input
              placeholder="Full name"
              value={registerForm.name}
              onChange={(e) => setRegisterForm((prev) => ({ ...prev, name: e.target.value }))}
              required
              aria-label="Registration full name"
            />
          </div>
          <div className="field">
            <input
              type="email"
              placeholder="Email"
              value={registerForm.email}
              onChange={(e) => setRegisterForm((prev) => ({ ...prev, email: e.target.value }))}
              required
              aria-label="Registration email"
            />
          </div>
          <div className="field">
            <input
              type="password"
              placeholder="Password"
              value={registerForm.password}
              onChange={(e) => setRegisterForm((prev) => ({ ...prev, password: e.target.value }))}
              required
              aria-label="Registration password"
            />
          </div>
          <div className="field">
            <input
              placeholder="Phone"
              value={registerForm.phone}
              onChange={(e) => setRegisterForm((prev) => ({ ...prev, phone: e.target.value }))}
              aria-label="Registration phone number"
            />
          </div>
          <div className="field">
            <input
              placeholder="Address"
              value={registerForm.address}
              onChange={(e) => setRegisterForm((prev) => ({ ...prev, address: e.target.value }))}
              aria-label="Registration delivery address"
            />
          </div>
          <Button type="submit" disabled={authLoading}>Register</Button>
        </form>

        <form className="panel" onSubmit={handleForgotPassword}>
          <h3>Forgot Password</h3>
          <p className="muted auth-help">Enter your email to receive a reset token.</p>
          <div className="field">
            <input
              type="email"
              placeholder="Email"
              value={forgotForm.email}
              onChange={(e) => setForgotForm({ email: e.target.value })}
              required
              aria-label="Forgot password email"
            />
          </div>
          <Button type="submit" disabled={authLoading}>Send reset token</Button>
        </form>

        <form className="panel" onSubmit={handleResetPassword}>
          <h3>Reset Password</h3>
          <p className="muted auth-help">Paste reset token from email and set a new password.</p>
          <div className="field">
            <input
              placeholder="Reset token"
              value={resetForm.token}
              onChange={(e) => setResetForm((prev) => ({ ...prev, token: e.target.value }))}
              required
              aria-label="Reset password token"
            />
          </div>
          <div className="field">
            <input
              type="password"
              placeholder="New password"
              value={resetForm.newPassword}
              onChange={(e) => setResetForm((prev) => ({ ...prev, newPassword: e.target.value }))}
              required
              aria-label="Reset password new password"
            />
          </div>
          <Button type="submit" disabled={authLoading}>Reset password</Button>
        </form>
      </div>
    </div>
  );
}
