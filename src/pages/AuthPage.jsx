import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import PageHead from '../components/seo/PageHead';
import Button from '../components/ui/Button';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60; // seconds

export default function AuthPage() {
  const { login, register, forgotPassword, resetPassword, verifyEmail, resendVerification, isLoggedIn } = useAuth();
  const { success, error, info } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/shop';

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ name: '', email: '', password: '', phone: '', address: '' });
  const [forgotForm, setForgotForm] = useState({ email: '' });
  const [resetForm, setResetForm] = useState({ token: '', newPassword: '' });

  const [authLoading, setAuthLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Email verification state
  const [verificationEmail, setVerificationEmail] = useState('');
  const [otpDigits, setOtpDigits] = useState(Array(OTP_LENGTH).fill(''));
  const [resendTimer, setResendTimer] = useState(0);
  const otpRefs = useRef([]);

  // activeTab can be: 'login', 'register', 'forgot', 'reset', 'verify'
  const getInitialTab = () => {
    if (location.pathname === '/auth/register') return 'register';
    if (location.pathname === '/auth/reset-password') return 'reset';
    return 'login';
  };
  const [activeTab, setActiveTab] = useState(getInitialTab);

  // Redirect if already logged in
  useEffect(() => {
    if (isLoggedIn && activeTab !== 'verify') {
      navigate(from, { replace: true });
    }
  }, [isLoggedIn, activeTab, from, navigate]);

  // Sync tab with route path
  useEffect(() => {
    if (location.pathname === '/auth/register') {
      setActiveTab('register');
    } else if (location.pathname === '/auth/reset-password') {
      setActiveTab('reset');
    } else if (location.pathname === '/auth/login') {
      setActiveTab('login');
    }
  }, [location.pathname]);

  // Resend cooldown timer
  useEffect(() => {
    if (resendTimer <= 0) return;
    const interval = setInterval(() => {
      setResendTimer((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [resendTimer]);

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
    try {
      const res = await runAuth(() => register(registerForm), 'Account created! Please verify your email.');
      
      // If the backend returned tokens directly (no verification needed), redirect
      if (res?.data?.accessToken) {
        navigate(from, { replace: true });
        return;
      }

      // Otherwise, move to the email verification step
      setVerificationEmail(registerForm.email);
      setOtpDigits(Array(OTP_LENGTH).fill(''));
      setResendTimer(RESEND_COOLDOWN);
      setActiveTab('verify');
    } catch {
      // Error already shown by runAuth
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    const res = await runAuth(() => forgotPassword(forgotForm), 'If this email exists, a reset token was sent.');
    if (res?.extractedToken) {
      setResetForm((prev) => ({ ...prev, token: res.extractedToken }));
      info(`Reset token received: ${res.extractedToken}`, 8000);
      setActiveTab('reset');
      navigate('/auth/reset-password');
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
    setActiveTab('login');
    navigate('/auth/login');
  };

  // OTP input handlers
  const handleOtpChange = useCallback((index, value) => {
    // Only allow single digit
    const digit = value.replace(/\D/g, '').slice(-1);
    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    // Auto-focus next input
    if (digit && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  }, []);

  const handleOtpKeyDown = useCallback((index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  }, [otpDigits]);

  const handleOtpPaste = useCallback((e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    const digits = pasted.split('');
    setOtpDigits((prev) => {
      const next = [...prev];
      digits.forEach((d, i) => { next[i] = d; });
      return next;
    });
    // Focus the input after the last pasted digit
    const focusIndex = Math.min(digits.length, OTP_LENGTH - 1);
    setTimeout(() => otpRefs.current[focusIndex]?.focus(), 0);
  }, []);

  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    const otp = otpDigits.join('');
    if (otp.length < OTP_LENGTH) {
      error(`Please enter the full ${OTP_LENGTH}-digit verification code.`);
      return;
    }
    try {
      await runAuth(
        () => verifyEmail({ email: verificationEmail, otp }),
        'Email verified successfully! Welcome to Shopyra.'
      );
      navigate(from, { replace: true });
    } catch {
      // Error already handled by runAuth
    }
  };

  const handleResendCode = async () => {
    if (resendTimer > 0) return;
    try {
      await runAuth(
        () => resendVerification({ email: verificationEmail }),
        'Verification code resent to your email.'
      );
      setResendTimer(RESEND_COOLDOWN);
      setOtpDigits(Array(OTP_LENGTH).fill(''));
      otpRefs.current[0]?.focus();
    } catch {
      // Error already handled
    }
  };

  const handleSwitchTab = (tab) => {
    setActiveTab(tab);
    if (tab === 'login') navigate('/auth/login');
    else if (tab === 'register') navigate('/auth/register');
    else if (tab === 'reset') navigate('/auth/reset-password');
  };

  const otpFilled = otpDigits.every((d) => d !== '');

  return (
    <div className="container section-spacing anim-fade-in">
      <PageHead title="Account Authentication" description="Login or register an account with Shopyra. Manage your orders, settings, and checkout items." />
      
      <div className="auth-container">
        <div className="auth-card" style={{ position: 'relative' }}>
          {authLoading && <div className="auth-loading-bar" />}

          {/* Tab Switcher Headers (Only show for login / register) */}
          {(activeTab === 'login' || activeTab === 'register') && (
            <div className="auth-tabs">
              <button
                type="button"
                className={`auth-tab-btn ${activeTab === 'login' ? 'active' : ''}`}
                onClick={() => handleSwitchTab('login')}
              >
                Sign In
              </button>
              <button
                type="button"
                className={`auth-tab-btn ${activeTab === 'register' ? 'active' : ''}`}
                onClick={() => handleSwitchTab('register')}
              >
                Create Account
              </button>
            </div>
          )}

          <div className="auth-card-body">
            {/* SIGN IN FORM */}
            {activeTab === 'login' && (
              <form onSubmit={handleLogin} className="stack-form">
                <h3>Welcome Back</h3>
                <p className="auth-desc">Sign in to access your orders and settings.</p>
                
                <div className="field">
                  <input
                    type="email"
                    placeholder="Email Address"
                    value={loginForm.email}
                    onChange={(e) => setLoginForm((prev) => ({ ...prev, email: e.target.value }))}
                    required
                    aria-label="Login email"
                  />
                </div>
                
                <div className="field">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Password"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm((prev) => ({ ...prev, password: e.target.value }))}
                    required
                    aria-label="Login password"
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>

                <div className="forgot-link-wrap">
                  <a href="#!" className="forgot-link" onClick={(e) => { e.preventDefault(); setActiveTab('forgot'); }}>
                    Forgot password?
                  </a>
                </div>

                <Button type="submit" className="auth-submit-btn" disabled={authLoading}>
                  {authLoading ? 'Signing In...' : 'Sign In'}
                </Button>

                <div className="auth-card-footer">
                  Don't have an account?{' '}
                  <a href="#!" onClick={(e) => { e.preventDefault(); handleSwitchTab('register'); }}>
                    Create one
                  </a>
                </div>
              </form>
            )}

            {/* REGISTER FORM */}
            {activeTab === 'register' && (
              <form onSubmit={handleRegister} className="stack-form">
                <h3>Create Account</h3>
                <p className="auth-desc">Join Shopyra for an elevated shopping experience.</p>
                
                <div className="field">
                  <input
                    placeholder="Full Name"
                    value={registerForm.name}
                    onChange={(e) => setRegisterForm((prev) => ({ ...prev, name: e.target.value }))}
                    required
                    aria-label="Registration full name"
                  />
                </div>
                
                <div className="field">
                  <input
                    type="email"
                    placeholder="Email Address"
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm((prev) => ({ ...prev, email: e.target.value }))}
                    required
                    aria-label="Registration email"
                  />
                </div>
                
                <div className="field">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Password"
                    value={registerForm.password}
                    onChange={(e) => setRegisterForm((prev) => ({ ...prev, password: e.target.value }))}
                    required
                    aria-label="Registration password"
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
                
                <div className="field">
                  <input
                    placeholder="Phone Number (Optional)"
                    value={registerForm.phone}
                    onChange={(e) => setRegisterForm((prev) => ({ ...prev, phone: e.target.value }))}
                    aria-label="Registration phone number"
                  />
                </div>
                
                <div className="field">
                  <input
                    placeholder="Delivery Address (Optional)"
                    value={registerForm.address}
                    onChange={(e) => setRegisterForm((prev) => ({ ...prev, address: e.target.value }))}
                    aria-label="Registration delivery address"
                  />
                </div>

                <Button type="submit" className="auth-submit-btn" disabled={authLoading}>
                  {authLoading ? 'Creating Account...' : 'Register'}
                </Button>

                <div className="auth-card-footer">
                  Already have an account?{' '}
                  <a href="#!" onClick={(e) => { e.preventDefault(); handleSwitchTab('login'); }}>
                    Sign In
                  </a>
                </div>
              </form>
            )}

            {/* EMAIL VERIFICATION FORM */}
            {activeTab === 'verify' && (
              <form onSubmit={handleVerifyEmail} className="stack-form verify-form">
                <div className="verify-icon-wrap">
                  <div className="verify-icon-circle">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </div>
                </div>

                <h3>Verify Your Email</h3>
                <p className="auth-desc">
                  We've sent a {OTP_LENGTH}-digit verification code to
                  <br />
                  <strong className="verify-email-highlight">{verificationEmail}</strong>
                </p>

                {/* OTP Input Fields */}
                <div className="otp-input-group" onPaste={handleOtpPaste}>
                  {otpDigits.map((digit, index) => (
                    <input
                      key={`otp-${index}`}
                      ref={(el) => { otpRefs.current[index] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      className={`otp-input ${digit ? 'otp-input--filled' : ''}`}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      onFocus={(e) => e.target.select()}
                      aria-label={`Verification digit ${index + 1}`}
                      autoFocus={index === 0}
                      disabled={authLoading}
                    />
                  ))}
                </div>

                <Button
                  type="submit"
                  className="auth-submit-btn"
                  disabled={authLoading || !otpFilled}
                >
                  {authLoading ? (
                    <span className="verify-btn-loading">
                      <span className="verify-spinner" />
                      Verifying...
                    </span>
                  ) : (
                    'Verify Email'
                  )}
                </Button>

                {/* Resend OTP section */}
                <div className="verify-resend-section">
                  <p className="verify-resend-text">
                    Didn't receive the code?
                  </p>
                  {resendTimer > 0 ? (
                    <p className="verify-resend-timer">
                      Resend available in <strong>{resendTimer}s</strong>
                    </p>
                  ) : (
                    <button
                      type="button"
                      className="verify-resend-btn"
                      onClick={handleResendCode}
                      disabled={authLoading}
                    >
                      Resend Verification Code
                    </button>
                  )}
                </div>

                <div className="auth-card-footer">
                  <a
                    href="#!"
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveTab('register');
                      setVerificationEmail('');
                      setOtpDigits(Array(OTP_LENGTH).fill(''));
                    }}
                  >
                    ← Back to Registration
                  </a>
                </div>
              </form>
            )}

            {/* FORGOT PASSWORD FORM */}
            {activeTab === 'forgot' && (
              <form onSubmit={handleForgotPassword} className="stack-form">
                <h3>Recover Password</h3>
                <p className="auth-desc">Enter your email and we'll send you a password recovery token.</p>
                
                <div className="field">
                  <input
                    type="email"
                    placeholder="Email Address"
                    value={forgotForm.email}
                    onChange={(e) => setForgotForm({ email: e.target.value })}
                    required
                    aria-label="Forgot password email"
                  />
                </div>

                <Button type="submit" className="auth-submit-btn" disabled={authLoading}>
                  {authLoading ? 'Sending Token...' : 'Send Recovery Token'}
                </Button>

                <div className="auth-card-footer">
                  <a href="#!" onClick={(e) => { e.preventDefault(); setActiveTab('login'); }}>
                    Back to Sign In
                  </a>
                </div>
              </form>
            )}

            {/* RESET PASSWORD FORM */}
            {activeTab === 'reset' && (
              <form onSubmit={handleResetPassword} className="stack-form">
                <h3>Reset Password</h3>
                <p className="auth-desc">Paste the token from your email and set a new password.</p>
                
                <div className="field">
                  <input
                    placeholder="Reset Token"
                    value={resetForm.token}
                    onChange={(e) => setResetForm((prev) => ({ ...prev, token: e.target.value }))}
                    required
                    aria-label="Reset password token"
                  />
                </div>
                
                <div className="field">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="New Password"
                    value={resetForm.newPassword}
                    onChange={(e) => setResetForm((prev) => ({ ...prev, newPassword: e.target.value }))}
                    required
                    aria-label="Reset password new password"
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>

                <Button type="submit" className="auth-submit-btn" disabled={authLoading}>
                  {authLoading ? 'Resetting Password...' : 'Reset Password'}
                </Button>

                <div className="auth-card-footer">
                  <a href="#!" onClick={(e) => { e.preventDefault(); setActiveTab('login'); }}>
                    Back to Sign In
                  </a>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
