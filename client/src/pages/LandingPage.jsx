import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Upload, BookOpen, MessageSquare, Calendar } from 'lucide-react';
import { StudyCopilotLogo, StudentMascot } from '../components/Doodles';
import './LandingPage.css';

const SAMPLE_EXPLANATIONS = {
  Beginner:
    'Deadlock is like two friends holding one pen and one notebook — neither can write until the other lets go.',
  'Exam-ready':
    'Deadlock occurs when processes hold resources while waiting indefinitely for resources held by other waiting processes (Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait).',
  'Deep dive':
    'A system enters deadlock iff its Resource Allocation Graph contains a cycle with single-instance resource types, preventable via ordering or Banker’s safety checks.',
};

export default function LandingPage() {
  const [mode, setMode] = useState('Exam-ready');

  return (
    <div className="landing-page">
      {/* Minimal Header */}
      <header className="landing-container">
        <nav className="landing-nav">
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <StudyCopilotLogo size={34} />
            <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>AI Study Copilot</span>
          </Link>

          <div className="landing-nav-links">
            <a href="#how">How it works</a>
            <a href="#features">Features</a>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <Link to="/login" className="btn btn-ghost btn-sm">
              Log in
            </Link>
            <Link to="/dashboard" className="btn btn-primary btn-sm">
              Start Studying
            </Link>
          </div>
        </nav>
      </header>

      {/* Calm, Spacious Hero */}
      <section className="landing-container landing-hero">
        <div>
          <span className="hero-tagline-hand">Your notes in. Your study plan out.</span>
          <h1 className="hero-title">
            A calm study space built around <span className="marker-yellow">your own notes.</span>
          </h1>
          <p className="hero-subtitle">
            Upload your lecture PDFs, DOCX notes, or slides. Understand tricky topics in
            plain language, ask questions with page citations, and plan exam revision
            without the overwhelm.
          </p>

          <div className="hero-actions">
            <Link to="/dashboard" className="btn btn-cobalt btn-lg">
              Start Studying
              <ArrowRight size={17} />
            </Link>
            <Link to="/register" className="btn btn-lg">
              Create Account
            </Link>
          </div>
        </div>

        {/* Original Minimal Paper Note Card (not a clone of screenshot) */}
        <div className="ink-card" style={{ background: 'var(--bg-card-pure)', padding: '1.6rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <StudentMascot size={54} />
              <div>
                <div className="font-hand" style={{ fontSize: '1.35rem', fontWeight: 700, lineHeight: 1.1 }}>
                  Study Note Preview
                </div>
                <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                  Operating Systems · Deadlocks
                </div>
              </div>
            </div>
          </div>

          <div className="segmented-control" style={{ marginBottom: '1rem' }}>
            {['Beginner', 'Exam-ready', 'Deep dive'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`segmented-option ${mode === m ? 'active' : ''}`}
              >
                {m}
              </button>
            ))}
          </div>

          <p style={{ margin: '0 0 1rem', fontSize: '0.94rem', color: 'var(--ink-secondary)', lineHeight: 1.65 }}>
            {SAMPLE_EXPLANATIONS[mode]}
          </p>

          <div
            style={{
              paddingTop: '0.75rem',
              borderTop: '1.5px dashed var(--border-warm)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.8rem',
              color: 'var(--ink-muted)',
            }}
          >
            <span>Source: OS_unit2.pdf · Page 9</span>
            <Link to="/study-room" style={{ fontWeight: 600, color: 'var(--blue-cobalt)' }}>
              Try Study Room →
            </Link>
          </div>
        </div>
      </section>

      {/* Simple 3-Step Workflow */}
      <section id="how" className="landing-container landing-section">
        <div className="section-header">
          <span className="font-hand" style={{ fontSize: '1.35rem', color: 'var(--blue-cobalt)' }}>
            How it works
          </span>
          <h2 className="section-title">Three quiet steps to exam readiness</h2>
        </div>

        <div className="steps-grid">
          {[
            {
              step: '1. Upload',
              bg: 'var(--blue-soft)',
              text: 'Drop your PDFs, DOCX files, or PPTX slides organized by subject.',
            },
            {
              step: '2. Learn & Ask',
              bg: 'var(--yellow-soft)',
              text: 'Read simple or exam-ready explanations and ask questions grounded in your notes.',
            },
            {
              step: '3. Revise',
              bg: 'var(--sage-soft)',
              text: 'Practice with flashcards, important questions, and a realistic exam schedule.',
            },
          ].map((item) => (
            <div key={item.step} className="paper-card" style={{ background: item.bg }}>
              <h3 style={{ margin: '0 0 0.4rem', fontSize: '1.05rem', fontWeight: 700 }}>{item.step}</h3>
              <p className="text-secondary" style={{ margin: 0, fontSize: '0.9rem' }}>
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Clean 4-Card Core Features */}
      <section id="features" className="landing-container landing-section">
        <div className="section-header">
          <span className="font-hand" style={{ fontSize: '1.35rem', color: 'var(--blue-cobalt)' }}>
            What’s inside
          </span>
          <h2 className="section-title">Everything you need, nothing extra</h2>
        </div>

        <div className="features-grid">
          {[
            {
              icon: Upload,
              title: 'Materials Library',
              desc: 'Keep PDF, DOCX, and PPTX notes tidy by subject and unit.',
            },
            {
              icon: BookOpen,
              title: 'Study Room & Summarizer',
              desc: 'Switch between Beginner, Exam-ready, Deep-dive, or Hinglish explanations.',
            },
            {
              icon: MessageSquare,
              title: 'Ask My Notes',
              desc: 'Get answers directly from your uploaded files with clear page references.',
            },
            {
              icon: Calendar,
              title: 'Flashcards & Revision Planner',
              desc: 'Flip active-recall cards and pace your revision around real exam dates.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="paper-card" style={{ display: 'flex', gap: '0.9rem', alignItems: 'flex-start' }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: 'var(--bg-paper)',
                  border: '1.5px solid var(--border-ink)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon size={18} />
              </div>
              <div>
                <h3 style={{ margin: '0 0 0.25rem', fontSize: '1rem', fontWeight: 700 }}>{title}</h3>
                <p className="text-secondary" style={{ margin: 0, fontSize: '0.88rem' }}>
                  {desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="landing-footer">
        <div
          className="landing-container"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <StudyCopilotLogo size={28} />
            <span style={{ fontWeight: 700 }}>AI Study Copilot</span>
            <span className="text-muted" style={{ fontSize: '0.84rem' }}>
              · Learn smarter. Revise better.
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <Link to="/dashboard" className="btn btn-primary btn-sm">
              Open Workspace
            </Link>
            <Link to="/login" className="btn btn-ghost btn-sm">
              Login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
