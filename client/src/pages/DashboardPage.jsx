import { Link, useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  BookOpenCheck,
  MessageSquareText,
  FileSpreadsheet,
  Code2,
  ClipboardCheck,
  Check,
  ArrowRight,
} from 'lucide-react';
import AppLayout from '../layouts/AppLayout';
import { useStudyUI } from '../context/StudyUIContext';
import './DashboardPage.css';

const TODAY_FORMATTED = new Date().toLocaleDateString('en-IN', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
});

export default function DashboardPage() {
  const navigate = useNavigate();
  const {
    user,
    materials,
    nextExam,
    tasks,
    toggleTask,
    subjects,
    topicProgress,
    setUploadModalOpen,
  } = useStudyUI();

  const completedCount = tasks.filter((t) => t.completed).length;
  const totalTopics = subjects.reduce((acc, s) => acc + s.totalTopics, 0);
  const completedTopics = subjects.reduce((acc, s) => acc + s.completedTopics, 0);
  const progressPct = totalTopics ? Math.round((completedTopics / totalTopics) * 100) : 0;
  const difficultTopics = topicProgress.filter((t) => t.status === 'Difficult');

  return (
    <AppLayout title="Dashboard" subtitle={TODAY_FORMATTED}>
      {/* Calm Greeting */}
      <section className="dash-header-card">
        <div>
          <span className="font-hand" style={{ fontSize: '1.35rem', color: 'var(--blue-cobalt)' }}>
            {user.program}
          </span>
          <h2 style={{ margin: '0.1rem 0 0.35rem', fontSize: '1.5rem', fontWeight: 800 }}>
            Hi {user.name.split(' ')[0]}, ready to study?
          </h2>
          <p className="text-secondary" style={{ margin: 0, fontSize: '0.92rem' }}>
            Suggested next: <span className="marker-yellow">DBMS · Normalization &amp; BCNF</span>
            {nextExam ? ` (${nextExam.subject} exam in ${nextExam.daysLeft} days)` : ''}.
          </p>
        </div>

        <Link to="/study-room" className="btn btn-cobalt">
          Open Study Room
          <ArrowRight size={16} />
        </Link>
      </section>

      {/* Quick Actions */}
      <section className="dash-actions-row" aria-label="Quick actions">
        <button type="button" className="dash-action-tile" onClick={() => setUploadModalOpen(true)}>
          <UploadCloud size={19} color="var(--blue-cobalt)" />
          <span>Upload Notes</span>
        </button>
        <button type="button" className="dash-action-tile" onClick={() => navigate('/study-room')}>
          <BookOpenCheck size={19} color="var(--green-check)" />
          <span>Explain a Topic</span>
        </button>
        <button type="button" className="dash-action-tile" onClick={() => navigate('/chat')}>
          <MessageSquareText size={19} color="#d97706" />
          <span>Ask My Notes</span>
        </button>
        <button type="button" className="dash-action-tile" onClick={() => navigate('/summarizer')}>
          <FileSpreadsheet size={19} color="#dc2626" />
          <span>Summarize Notes</span>
        </button>
        <button type="button" className="dash-action-tile" onClick={() => navigate('/code-explainer')}>
          <Code2 size={19} color="var(--blue-cobalt)" style={{ flexShrink: 0 }} />
          <div>
            <div style={{ lineHeight: 1.2 }}>Code Explainer</div>
            <div className="text-muted" style={{ fontSize: '0.75rem', fontWeight: 500, marginTop: '0.15rem' }}>
              Understand code line by line
            </div>
          </div>
        </button>
        <button type="button" className="dash-action-tile" onClick={() => navigate('/quiz-generator')}>
          <ClipboardCheck size={19} color="var(--green-check)" style={{ flexShrink: 0 }} />
          <div>
            <div style={{ lineHeight: 1.2 }}>AI Quiz Generator</div>
            <div className="text-muted" style={{ fontSize: '0.75rem', fontWeight: 500, marginTop: '0.15rem' }}>
              Practice MCQs from your notes
            </div>
          </div>
        </button>
      </section>

      {/* Main 2-Column Workspace */}
      <section className="dash-main-grid">
        {/* Left: Today's Study Tasks */}
        <div className="paper-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>Revision Tasks</h3>
              <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                {completedCount} of {tasks.length} done
              </span>
            </div>
            <Link to="/planner" className="text-muted" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Open Planner →
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            {tasks.length === 0 ? (
              <p className="text-muted" style={{ margin: '0.5rem 0', fontSize: '0.88rem' }}>
                No revision tasks yet. Add your first study task in the Planner!
              </p>
            ) : (
              tasks.slice(0, 5).map((task) => {
                const taskId = task._id || task.id;
                return (
                  <button
                    key={taskId}
                    type="button"
                    className="task-row"
                    onClick={() => toggleTask(taskId)}
                  >
                    <span className={`check-box ${task.completed ? 'checked' : ''}`}>
                      {task.completed && <Check size={12} strokeWidth={3} />}
                    </span>
                    <span style={{ color: 'var(--blue-cobalt)', fontWeight: 600, fontSize: '0.84rem', minWidth: 32 }}>
                      {task.day}
                    </span>
                    <span
                      style={{
                        flex: 1,
                        fontSize: '0.9rem',
                        color: task.completed ? 'var(--ink-muted)' : 'var(--ink-primary)',
                        textDecoration: task.completed ? 'line-through' : 'none',
                      }}
                    >
                      {task.title}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Next Exam + Recent Materials */}
        <div style={{ display: 'grid', gap: '1.15rem' }}>
          {nextExam && (
            <div
              className="paper-card"
              style={{
                background: 'var(--blue-soft)',
                borderColor: 'var(--blue-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <div>
                <div className="text-muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                  NEXT EXAM
                </div>
                <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>{nextExam.title}</div>
                <div className="text-secondary" style={{ fontSize: '0.82rem' }}>
                  {nextExam.date} · {difficultTopics.length} topics marked difficult
                </div>
              </div>
              <div
                style={{
                  background: 'var(--blue-cobalt)',
                  color: '#fff',
                  padding: '0.55rem 0.9rem',
                  borderRadius: 'var(--radius-sm)',
                  fontWeight: 800,
                  fontSize: '1.05rem',
                  whiteSpace: 'nowrap',
                }}
              >
                in {nextExam.daysLeft} days
              </div>
            </div>
          )}

          <div className="paper-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <strong style={{ fontSize: '0.94rem' }}>Overall Syllabus Progress</strong>
              <span className="font-mono" style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                {progressPct}%
              </span>
            </div>
            <div className="progress-bar-track" style={{ marginBottom: '0.45rem' }}>
              <div className="progress-bar-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <span className="text-muted" style={{ fontSize: '0.8rem' }}>
              {completedTopics} of {totalTopics} topics completed
            </span>
          </div>

          <div className="paper-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
              <strong style={{ fontSize: '0.96rem' }}>Recent Notes</strong>
              <Link to="/materials" className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                All ({materials.length}) →
              </Link>
            </div>
            <div style={{ display: 'grid', gap: '0.45rem' }}>
              {materials.length === 0 ? (
                <p className="text-muted" style={{ margin: 0, fontSize: '0.86rem' }}>
                  No notes uploaded yet. Click &ldquo;Upload Notes&rdquo; to get started.
                </p>
              ) : (
                materials.slice(0, 3).map((m) => (
                  <Link
                    key={m._id || m.id}
                    to="/materials"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.6rem',
                      padding: '0.45rem 0.55rem',
                      borderRadius: 8,
                      background: 'var(--bg-paper)',
                    }}
                  >
                    <span style={{ fontSize: '0.86rem', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {m.fileName}
                    </span>
                    <span className="text-muted" style={{ fontSize: '0.76rem', flexShrink: 0 }}>
                      {m.subject}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      <p className="text-muted" style={{ marginTop: '1.5rem', fontSize: '0.8rem', textAlign: 'center' }}>
        Coming Soon (Future Phase): Timed Mock Tests &amp; Live Multiplayer Study Rooms.
      </p>
    </AppLayout>
  );
}
