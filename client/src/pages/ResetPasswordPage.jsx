import { useState } from 'react';
import { Link, useNavigate, useSearchParams, Navigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, ShieldCheck } from 'lucide-react';
import { StudyCopilotLogo, StudentMascot } from '../components/Doodles';
import { useStudyUI } from '../context/StudyUIContext';
import api, { getApiErrorMessage } from '../services/api';
import './AuthPage.css';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, showToast } = useStudyUI();

  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      setError('Reset token is missing. Please request a new password reset link.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/auth/reset-password', {
        token,
        password,
        confirmPassword,
      });
      showToast(res.data.message || 'Password reset successful!', 'sage');
      navigate('/login', {
        replace: true,
        state: {
          resetMessage:
            res.data.message || 'Password reset successful! You can now log in.',
        },
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not reset password.'));
    } finally {
      setSubmitting(false);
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
                Choose a new password
              </h2>
              <p className="text-secondary" style={{ margin: 0, fontSize: '0.9rem' }}>
                Pick a strong password with at least 6 characters to secure your study desk.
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
              <ShieldCheck size={18} color="var(--blue-cobalt)" />
              <span className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                NEW PASSWORD
              </span>
            </div>
            <h1 style={{ margin: '0 0 0.25rem', fontSize: '1.4rem', fontWeight: 800 }}>
              Reset Password
            </h1>
            <p className="text-muted" style={{ margin: '0 0 1.25rem', fontSize: '0.88rem' }}>
              Enter and confirm your new password below.
            </p>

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

            {!token ? (
              <div
                style={{
                  background: 'var(--peach-soft)',
                  border: '1.5px solid #e49c79',
                  borderRadius: 'var(--radius-sm)',
                  padding: '1rem',
                  display: 'grid',
                  gap: '0.65rem',
                }}
              >
                <div style={{ fontWeight: 700, color: '#9a3e17', fontSize: '0.92rem' }}>
                  Invalid or missing reset link
                </div>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                  Please open the full Reset Password link from your email, or request a fresh link.
                </p>
                <div>
                  <Link to="/forgot-password" className="btn btn-cobalt btn-sm">
                    Request New Reset Link
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.95rem' }}>
                <div>
                  <label className="paper-label">New Password</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="paper-input"
                      placeholder="At least 6 characters"
                      value={password}
                      onChange={(e) => {
                        setError('');
                        setPassword(e.target.value);
                      }}
                      style={{ paddingRight: '2.5rem' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      style={{
                        position: 'absolute',
                        right: '0.6rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--ink-muted)',
                        padding: 4,
                      }}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="paper-label">Confirm New Password</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="paper-input"
                    placeholder="Re-enter your new password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setError('');
                      setConfirmPassword(e.target.value);
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-cobalt btn-lg"
                  style={{ marginTop: '0.2rem' }}
                >
                  {submitting ? 'Updating Password...' : 'Reset Password'}
                  <ArrowRight size={16} />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
