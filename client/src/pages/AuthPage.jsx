import { useState } from 'react';
import { Link, useNavigate, Navigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { StudyCopilotLogo, StudentMascot } from '../components/Doodles';
import { useStudyUI } from '../context/StudyUIContext';
import { getApiErrorMessage } from '../services/api';
import './AuthPage.css';

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, loginUser, registerUser } = useStudyUI();
  const requestedPath = location.state?.from?.pathname;
  const redirectPath =
    typeof requestedPath === 'string' && requestedPath.startsWith('/') && !requestedPath.startsWith('//')
      ? `${requestedPath}${location.state?.from?.search || ''}${location.state?.from?.hash || ''}`
      : '/dashboard';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [program, setProgram] = useState('MCA · Semester 2');
  const [college, setCollege] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const successNotice =
    !isRegister ? location.state?.verifiedMessage || location.state?.resetMessage || '' : '';

  if (isAuthenticated) {
    return <Navigate to={redirectPath} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim() || (isRegister && !name.trim())) {
      setError('Please fill in all required fields.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    setError('');
    setUnverifiedEmail('');
    try {
      if (isRegister) {
        const res = await registerUser({
          name: name.trim(),
          email: email.trim(),
          password,
          program: program.trim(),
          college: college.trim(),
        });
        if (res?.requiresVerification) {
          navigate('/verify-email', {
            replace: true,
            state: { email: res.email || email.trim(), fromRegister: true },
          });
          return;
        }
      } else {
        await loginUser({
          email: email.trim(),
          password,
        });
      }
      navigate(redirectPath, { replace: true });
    } catch (err) {
      if (err?.response?.data?.requiresVerification) {
        setUnverifiedEmail(err.response.data.email || email.trim());
      }
      setError(getApiErrorMessage(err, 'Authentication failed.'));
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
              <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.55rem', marginBottom: '1.25rem' }}>
                <StudyCopilotLogo size={30} />
                <strong style={{ fontSize: '1rem' }}>AI Study Copilot</strong>
              </Link>
              <h2 className="font-hand" style={{ fontSize: '2rem', margin: '0 0 0.4rem', lineHeight: 1.1 }}>
                {isRegister ? 'Create your study desk' : 'Welcome back'}
              </h2>
              <p className="text-secondary" style={{ margin: 0, fontSize: '0.9rem' }}>
                Your notes, summaries, flashcards, and exam schedule in one calm place.
              </p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <StudentMascot size={112} />
            </div>

            <Link to="/" className="text-muted" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
              ← Back to Home
            </Link>
          </div>

          <div className="auth-form-panel">
            <h1 style={{ margin: '0 0 0.25rem', fontSize: '1.4rem', fontWeight: 800 }}>
              {isRegister ? 'Sign up' : 'Log in'}
            </h1>
            <p className="text-muted" style={{ margin: '0 0 1.25rem', fontSize: '0.88rem' }}>
              {requestedPath
                ? 'Please log in to access that study feature.'
                : isRegister
                ? 'Set up your personal study workspace.'
                : 'Continue where you left off.'}
            </p>

            {successNotice && (
              <div
                style={{
                  background: 'var(--sage-soft)',
                  border: '1.5px solid #86c79c',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.55rem 0.85rem',
                  fontSize: '0.84rem',
                  color: '#176639',
                  marginBottom: '1rem',
                }}
              >
                {successNotice}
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
                <div>{error}</div>
                {unverifiedEmail && (
                  <Link
                    to="/verify-email"
                    state={{ email: unverifiedEmail }}
                    style={{
                      display: 'inline-block',
                      marginTop: '0.35rem',
                      fontWeight: 700,
                      color: 'var(--blue-cobalt)',
                      textDecoration: 'underline',
                    }}
                  >
                    Verify your email with OTP →
                  </Link>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.9rem' }}>
              {isRegister && (
                <>
                  <div>
                    <label className="paper-label">Full Name</label>
                    <input
                      className="paper-input"
                      placeholder="e.g., Priya Verma"
                      value={name}
                      onChange={(e) => {
                        setError('');
                        setName(e.target.value);
                      }}
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.7rem' }}>
                    <div>
                      <label className="paper-label">Course / Semester</label>
                      <input
                        className="paper-input"
                        placeholder="e.g., MCA · Sem 2"
                        value={program}
                        onChange={(e) => setProgram(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="paper-label">College (optional)</label>
                      <input
                        className="paper-input"
                        placeholder="Your college"
                        value={college}
                        onChange={(e) => setCollege(e.target.value)}
                      />
                    </div>
                  </div>
                </>
              )}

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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label className="paper-label" style={{ marginBottom: '0.35rem' }}>Password</label>
                  {!isRegister && (
                    <Link
                      to="/forgot-password"
                      style={{
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        color: 'var(--blue-cobalt)',
                        marginBottom: '0.35rem',
                      }}
                    >
                      Forgot password?
                    </Link>
                  )}
                </div>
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

              <button type="submit" disabled={submitting} className="btn btn-cobalt btn-lg" style={{ marginTop: '0.3rem' }}>
                {submitting
                  ? 'Please wait...'
                  : isRegister
                  ? 'Create Account'
                  : 'Enter Study Space'}
                <ArrowRight size={16} />
              </button>
            </form>

            <div style={{ marginTop: '1.2rem', fontSize: '0.86rem', textAlign: 'center', color: 'var(--ink-secondary)' }}>
              {isRegister ? (
                <>
                  Already have an account?{' '}
                  <Link to="/login" style={{ fontWeight: 700, color: 'var(--blue-cobalt)' }}>
                    Log in
                  </Link>
                </>
              ) : (
                <>
                  New here?{' '}
                  <Link to="/register" state={location.state} style={{ fontWeight: 700, color: 'var(--blue-cobalt)' }}>
                    Create an account
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
