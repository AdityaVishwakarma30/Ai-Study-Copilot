import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, KeyRound, CheckCircle2 } from 'lucide-react';
import { StudyCopilotLogo, StudentMascot } from '../components/Doodles';
import { useStudyUI } from '../context/StudyUIContext';
import api, { getApiErrorMessage } from '../services/api';
import './AuthPage.css';

export default function ForgotPasswordPage() {
  const { isAuthenticated, showToast } = useStudyUI();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Please enter your registered email address.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/auth/forgot-password', { email: cleanEmail });
      setSentMessage(
        res.data.message ||
          'If an account with that email exists, a password reset link has been sent.'
      );
      showToast('Reset instructions sent if account exists', 'blue');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not process password reset request.'));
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
                Reset your password
              </h2>
              <p className="text-secondary" style={{ margin: 0, fontSize: '0.9rem' }}>
                We’ll send a secure 15-minute reset link straight to your registered email.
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
              <KeyRound size={18} color="var(--blue-cobalt)" />
              <span className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                ACCOUNT RECOVERY
              </span>
            </div>
            <h1 style={{ margin: '0 0 0.25rem', fontSize: '1.4rem', fontWeight: 800 }}>
              Forgot Password?
            </h1>
            <p className="text-muted" style={{ margin: '0 0 1.25rem', fontSize: '0.88rem' }}>
              Enter your email address and we’ll send you a link to reset your password.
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

            {sentMessage ? (
              <div
                style={{
                  background: 'var(--sage-soft)',
                  border: '1.5px solid #86c79c',
                  borderRadius: 'var(--radius-sm)',
                  padding: '1rem',
                  display: 'grid',
                  gap: '0.65rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, color: '#176639' }}>
                  <CheckCircle2 size={18} />
                  Check your inbox
                </div>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
                  {sentMessage}
                </p>
                <p className="text-muted" style={{ margin: 0, fontSize: '0.8rem' }}>
                  Didn’t see it? Check your spam folder or try again in a few minutes.
                </p>
                <div style={{ marginTop: '0.25rem' }}>
                  <Link to="/login" className="btn btn-primary btn-sm">
                    Return to Login
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.95rem' }}>
                <div>
                  <label className="paper-label">Registered Email</label>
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

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-cobalt btn-lg"
                  style={{ marginTop: '0.2rem' }}
                >
                  {submitting ? 'Sending Reset Link...' : 'Send Reset Link'}
                  <ArrowRight size={16} />
                </button>
              </form>
            )}

            <div style={{ marginTop: '1.2rem', fontSize: '0.86rem', textAlign: 'center', color: 'var(--ink-secondary)' }}>
              Remembered your password?{' '}
              <Link to="/login" style={{ fontWeight: 700, color: 'var(--blue-cobalt)' }}>
                Log in
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
