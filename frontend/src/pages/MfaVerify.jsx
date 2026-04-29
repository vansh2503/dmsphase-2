/**
 * MFA Verification Page
 * Step 2 of login for users with MFA enabled.
 * User enters the 6-digit code from Google Authenticator.
 */
import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { ShieldCheck, Car, AlertCircle, ArrowLeft } from 'lucide-react';

const MfaVerify = () => {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef([]);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // sessionToken passed from Login page via router state
  const sessionToken = location.state?.sessionToken;

  // If no session token, redirect back to login
  useEffect(() => {
    if (!sessionToken) {
      navigate('/login', { replace: true });
    }
  }, [sessionToken, navigate]);

  // Auto-focus first input on mount
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleChange = (index, value) => {
    // Accept only digits
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value.slice(-1); // take last char if pasted
    setOtp(newOtp);
    setError('');

    // Auto-advance to next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all 6 digits are filled
    if (newOtp.every(d => d !== '') && newOtp.join('').length === 6) {
      submitOtp(newOtp.join(''));
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      const newOtp = pasted.split('');
      setOtp(newOtp);
      inputRefs.current[5]?.focus();
      submitOtp(pasted);
    }
  };

  const submitOtp = async (code) => {
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      const response = await authService.verifyOtp(sessionToken, code);
      if (response.success) {
        const user = response.data.user;
        login(response.data.token, { ...user, name: user.fullName || user.name });
        navigate('/dashboard', { replace: true });
      } else {
        setError('Verification failed. Please try again.');
        setOtp(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Invalid OTP code. Please try again.';
      setError(msg);
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length !== 6) {
      setError('Please enter all 6 digits.');
      return;
    }
    submitOtp(code);
  };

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
            Two-Factor Authentication
          </p>
          <p style={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.55)', lineHeight: 1.6, maxWidth: 320 }}>
            Your account is protected with Google Authenticator. Enter the 6-digit code from your authenticator app to continue.
          </p>
          <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)' }}>
            <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.6)', lineHeight: 1.6 }}>
              Open <strong style={{ color: 'rgba(255,255,255,0.9)' }}>Google Authenticator</strong> on your phone and enter the 6-digit code shown for <strong style={{ color: 'rgba(255,255,255,0.9)' }}>Hyundai DMS</strong>.
            </p>
          </div>
        </div>
      </div>

      {/* Form Panel */}
      <div className="auth-form-panel">
        <div className="auth-form-card">
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.75rem' }}>
            <div style={{
              width: 44, height: 44,
              backgroundColor: '#EFF6FF',
              borderRadius: 10,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
            }}>
              <ShieldCheck style={{ width: 22, height: 22, color: '#002C5F' }} />
            </div>
            <div>
              <h1 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0F172A', marginBottom: 2 }}>
                Verify your identity
              </h1>
              <p style={{ fontSize: '0.8125rem', color: '#64748B' }}>
                Enter the 6-digit code from Google Authenticator
              </p>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="alert-banner danger" style={{ marginBottom: '1.25rem' }}>
              <AlertCircle style={{ width: 16, height: 16, color: '#DC2626', flexShrink: 0, marginTop: 1 }} />
              <p style={{ fontSize: '0.8125rem', color: '#DC2626' }}>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* OTP Input Grid */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 500, color: '#374151', marginBottom: '0.75rem' }}>
                Authentication Code
              </label>
              <div
                style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}
                onPaste={handlePaste}
              >
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={el => inputRefs.current[index] = el}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={e => handleChange(index, e.target.value)}
                    onKeyDown={e => handleKeyDown(index, e)}
                    disabled={loading}
                    style={{
                      width: 48,
                      height: 56,
                      textAlign: 'center',
                      fontSize: '1.375rem',
                      fontWeight: 700,
                      border: `2px solid ${error ? '#FCA5A5' : digit ? '#002C5F' : '#CBD5E1'}`,
                      borderRadius: 8,
                      outline: 'none',
                      backgroundColor: loading ? '#F8FAFC' : '#fff',
                      color: '#0F172A',
                      transition: 'border-color 0.15s',
                      cursor: loading ? 'not-allowed' : 'text',
                    }}
                    onFocus={e => { if (!error) e.target.style.borderColor = '#00AAD2'; }}
                    onBlur={e => { e.target.style.borderColor = error ? '#FCA5A5' : digit ? '#002C5F' : '#CBD5E1'; }}
                  />
                ))}
              </div>
              <p style={{ textAlign: 'center', fontSize: '0.75rem', color: '#94A3B8', marginTop: '0.5rem' }}>
                Code refreshes every 30 seconds
              </p>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || otp.join('').length !== 6}
              className="btn btn-primary btn-lg"
              style={{ width: '100%', justifyContent: 'center' }}
            >
              {loading ? (
                <><span className="spinner spinner-sm" /> Verifying...</>
              ) : 'Verify & Sign In'}
            </button>
          </form>

          {/* Back to login */}
          <div style={{ marginTop: '1.25rem', textAlign: 'center' }}>
            <Link
              to="/login"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.8125rem', color: '#64748B', textDecoration: 'none' }}
            >
              <ArrowLeft style={{ width: 14, height: 14 }} />
              Back to login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MfaVerify;
