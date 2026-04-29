import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { LoginSchema } from '../utils/schemas';
import { Mail, Lock, Car, AlertCircle, AlertTriangle, ShieldOff, Clock } from 'lucide-react';

// ── Helper: parse structured backend error messages ──────────────────────────
// Backend sends:  "ACCOUNT_LOCKED:2026-04-29T03:45:00"
//                 "INVALID_CREDENTIALS:3"   (3 attempts remaining)
const parseLoginError = (rawMessage) => {
  if (!rawMessage) return { type: 'generic', message: 'Login failed. Please check your credentials.' };

  if (rawMessage.startsWith('ACCOUNT_LOCKED:')) {
    const lockedUntil = rawMessage.replace('ACCOUNT_LOCKED:', '');
    // Parse ISO datetime and format nicely
    try {
      const dt = new Date(lockedUntil.replace('T', ' '));
      const timeStr = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return { type: 'locked', lockedUntil: timeStr };
    } catch {
      return { type: 'locked', lockedUntil: lockedUntil };
    }
  }

  if (rawMessage.startsWith('INVALID_CREDENTIALS:')) {
    const remaining = parseInt(rawMessage.replace('INVALID_CREDENTIALS:', ''), 10);
    return { type: 'warning', remaining };
  }

  return { type: 'generic', message: rawMessage };
};

// ── Alert component variants ─────────────────────────────────────────────────
const LoginAlert = ({ errorInfo }) => {
  if (!errorInfo) return null;

  // Account locked
  if (errorInfo.type === 'locked') {
    return (
      <div style={{
        display: 'flex', gap: '0.75rem', padding: '1rem',
        backgroundColor: '#FEF2F2', border: '1px solid #FECACA',
        borderLeft: '4px solid #DC2626', borderRadius: 8,
        marginBottom: '1rem',
      }}>
        <ShieldOff style={{ width: 18, height: 18, color: '#DC2626', flexShrink: 0, marginTop: 1 }} />
        <div>
          <p style={{ fontSize: '0.875rem', fontWeight: 700, color: '#DC2626', marginBottom: 2 }}>
            Account Temporarily Locked
          </p>
          <p style={{ fontSize: '0.8125rem', color: '#B91C1C', lineHeight: 1.5 }}>
            Too many failed login attempts. Your account has been locked for 10 minutes.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', marginTop: '0.5rem' }}>
            <Clock style={{ width: 13, height: 13, color: '#DC2626' }} />
            <p style={{ fontSize: '0.75rem', color: '#DC2626', fontWeight: 600 }}>
              Try again after {errorInfo.lockedUntil}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Warning — attempts remaining
  if (errorInfo.type === 'warning') {
    const { remaining } = errorInfo;
    const isLastChance = remaining === 1;
    const bgColor = isLastChance ? '#FEF2F2' : '#FFFBEB';
    const borderColor = isLastChance ? '#FECACA' : '#FDE68A';
    const accentColor = isLastChance ? '#DC2626' : '#D97706';
    const textColor = isLastChance ? '#B91C1C' : '#92400E';
    const Icon = isLastChance ? AlertCircle : AlertTriangle;

    return (
      <div style={{
        display: 'flex', gap: '0.75rem', padding: '1rem',
        backgroundColor: bgColor,
        border: `1px solid ${borderColor}`,
        borderLeft: `4px solid ${accentColor}`,
        borderRadius: 8,
        marginBottom: '1rem',
      }}>
        <Icon style={{ width: 18, height: 18, color: accentColor, flexShrink: 0, marginTop: 1 }} />
        <div>
          <p style={{ fontSize: '0.875rem', fontWeight: 700, color: accentColor, marginBottom: 2 }}>
            Incorrect credentials
          </p>
          <p style={{ fontSize: '0.8125rem', color: textColor, lineHeight: 1.5 }}>
            {isLastChance
              ? '⚠️ Last attempt! Your account will be locked for 10 minutes after one more failed login.'
              : `You have ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining before your account is locked.`}
          </p>
        </div>
      </div>
    );
  }

  // Generic error
  return (
    <div className="alert-banner danger" style={{ marginBottom: '1rem' }}>
      <AlertCircle style={{ width: 16, height: 16, color: '#DC2626', flexShrink: 0, marginTop: 1 }} />
      <p style={{ fontSize: '0.8125rem', color: '#DC2626' }}>{errorInfo.message}</p>
    </div>
  );
};

// ── Main Login Component ──────────────────────────────────────────────────────
const Login = () => {
  const [errorInfo, setErrorInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(LoginSchema),
    defaultValues: { email: '', password: '' }
  });

  const onSubmit = async (data) => {
    setErrorInfo(null);
    setLoading(true);

    try {
      const response = await authService.login(data.email, data.password);

      // MFA required — redirect to OTP verification page
      if (response.mfaRequired) {
        navigate('/mfa-verify', { state: { sessionToken: response.sessionToken } });
        return;
      }

      if (response.success) {
        const user = response.data.user;
        login(response.data.token, { ...user, name: user.fullName || user.name });
        navigate('/dashboard');
      } else if (response.token) {
        login(response.token, response.user || response);
        navigate('/dashboard');
      } else {
        setErrorInfo({ type: 'generic', message: response.message || 'Login failed.' });
      }
    } catch (err) {
      const rawMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        '';
      setErrorInfo(parseLoginError(rawMsg));
    } finally {
      setLoading(false);
    }
  };

  const isLocked = errorInfo?.type === 'locked';

  return (
    <div className="auth-layout">
      {/* Brand Panel */}
      <div className="auth-brand-panel">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{
            width: 52, height: 52,
            backgroundColor: 'rgba(255,255,255,0.15)',
            borderRadius: 12,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            marginBottom: '1.5rem',
            border: '1px solid rgba(255,255,255,0.2)',
          }}>
            <Car style={{ width: 26, height: 26, color: '#fff' }} />
          </div>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, color: '#fff', letterSpacing: '-0.03em', lineHeight: 1.1, marginBottom: '0.75rem' }}>
            HYUNDAI
          </h2>
          <p style={{ fontSize: '1.125rem', fontWeight: 600, color: 'rgba(255,255,255,0.85)', marginBottom: '0.5rem' }}>
            Dealer Management System
          </p>
          <p style={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.55)', lineHeight: 1.6, maxWidth: 320 }}>
            Streamline your dealership operations — manage inventory, bookings, test drives, and reporting in one place.
          </p>
          <div style={{ marginTop: '2.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {['Real-time inventory tracking', 'Booking & delivery management', 'Test drive scheduling', 'Performance analytics'].map((f) => (
              <div key={f} style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#00AAD2', flexShrink: 0 }} />
                <span style={{ fontSize: '0.8125rem', color: 'rgba(255,255,255,0.7)' }}>{f}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Form Panel */}
      <div className="auth-form-panel">
        <div className="auth-form-card">
          <div style={{ marginBottom: '1.75rem' }}>
            <h1 style={{ fontSize: '1.375rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.25rem' }}>
              Sign in
            </h1>
            <p style={{ fontSize: '0.8125rem', color: '#64748B' }}>
              Enter your credentials to access your account
            </p>
          </div>

          {/* Dynamic alert */}
          <LoginAlert errorInfo={errorInfo} />

          <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Email */}
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                Email Address <span className="text-red-500">*</span>
              </label>
              <div className="input-with-icon">
                <Mail className="input-icon" style={{ width: 15, height: 15 }} />
                <input
                  id="login-email"
                  type="text"
                  {...register('email')}
                  className={`input-field ${errors.email ? 'border border-red-500' : ''}`}
                  placeholder="your@email.com"
                  disabled={isLocked}
                />
              </div>
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div className="form-group">
              <label className="form-label" htmlFor="login-password">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="input-with-icon">
                <Lock className="input-icon" style={{ width: 15, height: 15 }} />
                <input
                  id="login-password"
                  type="password"
                  {...register('password')}
                  className={`input-field ${errors.password ? 'border border-red-500' : ''}`}
                  placeholder="••••••••"
                  disabled={isLocked}
                />
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={loading || isLocked}
              className="btn btn-primary btn-lg"
              style={{ justifyContent: 'center', marginTop: '0.25rem', opacity: isLocked ? 0.5 : 1 }}
            >
              {loading ? (
                <><span className="spinner spinner-sm" /> Signing in...</>
              ) : isLocked ? (
                <><ShieldOff style={{ width: 16, height: 16 }} /> Account Locked</>
              ) : 'Sign In'}
            </button>

            <p style={{ textAlign: 'center', fontSize: '0.8125rem', color: '#64748B' }}>
              Don't have an account?{' '}
              <Link to="/signup" style={{ color: '#002C5F', fontWeight: 600, textDecoration: 'none' }}>
                Create one
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
