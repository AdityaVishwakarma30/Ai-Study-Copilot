import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, Navigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, RefreshCw, MailCheck } from 'lucide-react';
import { StudyCopilotLogo, StudentMascot } from '../components/Doodles';
import { useStudyUI } from '../context/StudyUIContext';
import api, { getApiErrorMessage } from '../services/api';
import './AuthPage.css';

export default function VerifyEmailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, showToast } = useStudyUI();

  const initialEmail = location.state?.email || searchParams.get('email') || '';
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(location.state?.fromRegister ? 60 : 0);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState(
    location.state?.fromRegister
      ? 'We sent a 6-digit verification code to your email. It expires in 10 minutes.'
      : ''
  );

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleVerify = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    const cleanOtp = otp.trim();
    if (!cleanEmail || !/^\d{6}$/.test(cleanOtp)) {
      setError('Please enter your email and the 6-digit numeric OTP.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/auth/verify-email', { email: cleanEmail, otp: cleanOtp });
      showToast(res.data.message || 'Email verified!', 'sage');
      navigate('/login', {
        replace: true,
        state: {
          verifiedMessage:
            res.data.message || 'Email verified successfully! You can now log in.',
        },
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'OTP verification failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Please enter your registered email address first.');
      return;
    }
    if (cooldown > 0 || resending) return;

    setResending(true);
    setError('');
    try {
      const res = await api.post('/auth/resend-otp', { email: cleanEmail });
      setCooldown(res.data.cooldownSeconds || 60);
      setInfoMsg(res.data.message || 'A new 6-digit OTP has been sent to your email.');
      showToast('New OTP sent!', 'blue');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not resend OTP.'));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-page" style={{ background: 'var(--bg-paper)' }}>
      <div
        className="ink-card"
        style={{ width: '100%', maxWidth: 820, padding: 0, overflow: 'hidden' }}
      >
        <div className="auth-grid">
          <div className="auth-aside">
            <div>
              <Link
                to="/"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  marginBottom: '1.25rem',
                }}
              >
                <StudyCopilotLogo size={30} />
                <strong style={{ fontSize: '1rem' }}>AI Study Copilot</strong>
              </Link>
              <h2 className="font-hand" style={{ fontSize: '2rem', margin: '0 0 0.4rem', lineHeight: 1.1 }}>
                Check your inbox
              </h2>
              <p className="text-secondary" style={{ margin: 0, fontSize: '0.9rem' }}>
                Verify your email address to keep your notes and study space secure.
              </p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <StudentMascot size={112} />
            </div>

            <Link to="/login" className="text-muted" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
              ← Back to Login
            </Link>
          </div>

          <div className="auth-form-panel">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
              <MailCheck size={18} color="var(--blue-cobalt)" />
              <span className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                EMAIL VERIFICATION
              </span>
            </div>
            <h1 style={{ margin: '0 0 0.25rem', fontSize: '1.4rem', fontWeight: 800 }}>
              Verify Your Email
            </h1>
            <p className="text-muted" style={{ margin: '0 0 1.2rem', fontSize: '0.88rem' }}>
              Enter the 6-digit OTP sent to your email address.
            </p>

            {infoMsg && (
              <div
                style={{
                  background: 'var(--blue-soft)',
                  border: '1.5px solid var(--blue-border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.55rem 0.85rem',
                  fontSize: '0.84rem',
                  color: '#1e3a8a',
                  marginBottom: '1rem',
                }}
              >
                {infoMsg}
              </div>
            )}

            {error && (
              <div
                style={{
                  background: 'var(--coral-soft)',
                  border: '1.5px solid #ef9a9a',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.55rem 0.85rem',
                  fontSize: '0.84rem',
                  color: '#b71c1c',
                  marginBottom: '1rem',
                }}
              >
                {error}
              </div>
            )}

            <form onSubmit={handleVerify} style={{ display: 'grid', gap: '0.95rem' }}>
              <div>
                <label className="paper-label">Email</label>
                <input
                  type="email"
                  className="paper-input"
                  placeholder="you@college.edu"
                  value={email}
                  onChange={(e) => {
                    setError('');
                    setEmail(e.target.value);
                  }}
                />
              </div>

              <div>
                <label className="paper-label">6-Digit OTP</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className="paper-input font-mono"
                  placeholder="000000"
                  value={otp}
                  onChange={(e) => {
                    setError('');
                    setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                  }}
                  style={{
                    fontSize: '1.35rem',
                    fontWeight: 700,
                    letterSpacing: '0.4rem',
                    textAlign: 'center',
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn btn-cobalt btn-lg"
                style={{ marginTop: '0.2rem' }}
              >
                {submitting ? 'Verifying...' : 'Verify Email'}
                <ArrowRight size={16} />
              </button>
            </form>

            <div
              style={{
                marginTop: '1.15rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.5rem',
                fontSize: '0.85rem',
              }}
            >
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={cooldown > 0 || resending}
                onClick={handleResend}
              >
                <RefreshCw size={14} />
                {resending
                  ? 'Sending...'
                  : cooldown > 0
                  ? `Resend OTP in ${cooldown}s`
                  : 'Resend OTP'}
              </button>

              <Link to="/register" style={{ fontWeight: 600, color: 'var(--ink-secondary)' }}>
                Use different email
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
