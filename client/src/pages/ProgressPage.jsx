import { useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import AppLayout from '../layouts/AppLayout';
import EmptyState from '../components/EmptyState';
import { useStudyUI } from '../context/StudyUIContext';

export default function ProgressPage() {
  const navigate = useNavigate();
  const {
    topicProgress,
    updateTopicDifficulty,
    deleteTopicProgress,
    sessions,
    deleteStudySession,
  } = useStudyUI();

  const hasActivity = topicProgress.length > 0 || sessions.length > 0;

  // Build real weekly hours chart from user's recorded sessions (no fake stats)
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const chartMap = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };
  sessions.forEach((s) => {
    const rawDate = s.studiedAt || s.createdAt;
    if (!rawDate) return;
    const day = dayNames[new Date(rawDate).getDay()];
    if (chartMap[day] !== undefined) {
      chartMap[day] += Number(((s.durationMinutes || 0) / 60).toFixed(2));
    }
  });
  const chartData = Object.entries(chartMap).map(([day, hours]) => ({ day, hours }));

  return (
    <AppLayout
      title="Progress & History"
      subtitle="Topic confidence ratings and recent study sessions"
    >
      {!hasActivity ? (
        <EmptyState
          title="No study activity yet"
          description="Once you study topics or log sessions, your real progress chart and study history will appear here."
          actionLabel="Open Study Room"
          onAction={() => navigate('/study-room')}
        />
      ) : (
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '1.25rem' }} className="progress-grid">
            <section className="paper-card">
              <h3 style={{ margin: '0 0 0.85rem', fontSize: '1.02rem', fontWeight: 700 }}>
                Weekly Study Hours
              </h3>
              <div style={{ width: '100%', height: 220 }}>
                <ResponsiveContainer>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="4 4" stroke="#e4ddd0" />
                    <XAxis dataKey="day" tick={{ fill: '#4c483f', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#4c483f', fontSize: 12 }} unit="h" />
                    <Tooltip
                      contentStyle={{
                        background: '#fffdf9',
                        border: '1.5px solid #1e1d1a',
                        borderRadius: '10px',
                      }}
                    />
                    <Bar dataKey="hours" fill="#cfe2fc" stroke="#1e1d1a" strokeWidth={1.5} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="paper-card">
              <h3 style={{ margin: '0 0 0.85rem', fontSize: '1.02rem', fontWeight: 700 }}>
                Topics Confidence
              </h3>
              {topicProgress.length === 0 ? (
                <p className="text-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                  No topic ratings recorded yet.
                </p>
              ) : (
                <div style={{ display: 'grid', gap: '0.55rem' }}>
                  {topicProgress.map((item) => (
                    <div
                      key={item._id || item.topic}
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        padding: '0.45rem 0',
                        borderBottom: '1px solid var(--border-warm)',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{item.topic}</div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {item.subjectName || item.subject}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <div className="segmented-control">
                          {['Easy', 'Okay', 'Difficult'].map((level) => (
                            <button
                              key={level}
                              type="button"
                              onClick={() =>
                                updateTopicDifficulty(item.topic, level, item.subjectName || item.subject)
                              }
                              className={`segmented-option ${item.status === level ? 'active' : ''}`}
                              style={{ padding: '0.2rem 0.55rem', fontSize: '0.74rem' }}
                            >
                              {level}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => deleteTopicProgress(item._id || item.id)}
                          aria-label={`Delete progress for ${item.topic}`}
                          title="Delete topic progress"
                          style={{ padding: '0.25rem', color: 'var(--ink-muted)' }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="paper-card">
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.02rem', fontWeight: 700 }}>
              Recent Study Sessions
            </h3>
            {sessions.length === 0 ? (
              <p className="text-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                No study sessions logged yet.
              </p>
            ) : (
              <div style={{ display: 'grid', gap: '0.5rem' }}>
                {sessions.map((s) => (
                  <div
                    key={s._id || s.id}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.45rem 0',
                      borderBottom: '1px dashed var(--border-warm)',
                      fontSize: '0.88rem',
                    }}
                  >
                    <span style={{ fontWeight: 500, flex: 1 }}>{s.activityLabel || s.activity}</span>
                    <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                      {new Date(s.studiedAt || s.createdAt).toLocaleDateString()} · {s.durationMinutes} mins
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => deleteStudySession(s._id || s.id)}
                      aria-label={`Delete history entry: ${s.activityLabel || s.activity}`}
                      title="Delete history entry"
                      style={{ padding: '0.25rem', color: 'var(--ink-muted)' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <style>{`
        @media (max-width: 880px) {
          .progress-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </AppLayout>
  );
}
