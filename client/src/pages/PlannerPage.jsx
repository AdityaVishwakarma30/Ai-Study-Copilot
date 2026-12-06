import { useState } from 'react';
import { Check, Plus, RefreshCw, Trash2 } from 'lucide-react';
import AppLayout from '../layouts/AppLayout';
import { useStudyUI } from '../context/StudyUIContext';

export default function PlannerPage() {
  const {
    subjects,
    exams,
    addExam,
    deleteExam,
    tasks,
    toggleTask,
    deleteTask,
    addTask,
    rescheduleIncompleteTasks,
    generateBalancedPlan,
    user,
    setUser,
  } = useStudyUI();

  const [examSubject, setExamSubject] = useState(subjects[0]?.name || 'DBMS');
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState('2026-12-26');
  const [taskDay, setTaskDay] = useState('Thu');
  const [taskSubject, setTaskSubject] = useState(subjects[0]?.name || 'DBMS');
  const [taskTopic, setTaskTopic] = useState('');
  const [taskDiff, setTaskDiff] = useState('Difficult');
  const [showCompletedOnly, setShowCompletedOnly] = useState(false);

  const visibleTasks = tasks.filter((t) => (showCompletedOnly ? t.completed : true));

  const handleAddExam = async (e) => {
    e.preventDefault();
    if (!examTitle.trim() || !examDate) return;
    await addExam(examSubject, examTitle, examDate);
    setExamTitle('');
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!taskTopic.trim()) return;
    await addTask({
      day: taskDay,
      subject: taskSubject,
      title: `${taskSubject} · ${taskTopic.trim()}`,
      difficulty: taskDiff,
    });
    setTaskTopic('');
  };

  return (
    <AppLayout
      title="Study & Exam Planner"
      subtitle="Plan realistic daily revision around your exam dates"
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 0.9fr', gap: '1.35rem', alignItems: 'start' }} className="planner-grid">
        {/* Left: Weekly Revision Plan */}
        <section className="ink-card" style={{ display: 'grid', gap: '1rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Weekly Revision Plan</h2>
              <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                Budget: {user.dailyStudyHours} hrs/day
              </span>
            </div>

            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn-sm ${showCompletedOnly ? 'btn-sage' : ''}`}
                onClick={() => setShowCompletedOnly((v) => !v)}
              >
                {showCompletedOnly ? 'Show All' : 'Completed'}
              </button>
              <button type="button" className="btn btn-yellow btn-sm" onClick={rescheduleIncompleteTasks}>
                <RefreshCw size={13} />
                Reschedule
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gap: '0.35rem' }}>
            {visibleTasks.length === 0 ? (
              <p className="text-muted" style={{ margin: '0.5rem 0', fontSize: '0.88rem' }}>
                No revision tasks yet. Add your first topic below.
              </p>
            ) : (
              visibleTasks.map((task) => {
                const taskId = task._id || task.id;
                return (
                  <div
                    key={taskId}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.7rem',
                      padding: '0.6rem 0.55rem',
                      borderRadius: 'var(--radius-sm)',
                      border: 'none',
                      background: 'transparent',
                      width: '100%',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => toggleTask(taskId)}
                      style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.7rem',
                        padding: 0,
                        border: 'none',
                        background: 'transparent',
                        textAlign: 'left',
                      }}
                    >
                      <span className={`check-box ${task.completed ? 'checked' : ''}`}>
                        {task.completed && <Check size={12} strokeWidth={3} />}
                      </span>
                      <span style={{ color: 'var(--blue-cobalt)', fontWeight: 700, minWidth: 32, fontSize: '0.86rem' }}>
                        {task.day}
                      </span>
                      <span
                        style={{
                          flex: 1,
                          fontSize: '0.92rem',
                          textDecoration: task.completed ? 'line-through' : 'none',
                          color: task.completed ? 'var(--ink-muted)' : 'var(--ink-primary)',
                        }}
                      >
                        {task.title}
                      </span>
                    </button>
                    <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                      {task.difficulty}
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => deleteTask(taskId)}
                      aria-label={`Delete ${task.title}`}
                      title="Delete task"
                      style={{ padding: '0.25rem', marginLeft: '0.35rem', color: 'var(--ink-muted)' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Simple Add Task Row */}
          <form
            onSubmit={handleAddTask}
            style={{
              paddingTop: '0.85rem',
              borderTop: '1px solid var(--border-warm)',
              display: 'grid',
              gridTemplateColumns: '76px 94px 1fr 105px auto',
              gap: '0.45rem',
            }}
            className="add-task-row"
          >
            <select className="paper-select" value={taskDay} onChange={(e) => setTaskDay(e.target.value)}>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
            <select className="paper-select" value={taskSubject} onChange={(e) => setTaskSubject(e.target.value)}>
              {(subjects.length > 0 ? subjects : [{ _id: 'default', name: 'GENERAL' }]).map((s) => (
                <option key={s._id || s.id} value={s.name}>{s.name}</option>
              ))}
            </select>
            <input
              className="paper-input"
              placeholder="Add topic..."
              value={taskTopic}
              onChange={(e) => setTaskTopic(e.target.value)}
            />
            <select className="paper-select" value={taskDiff} onChange={(e) => setTaskDiff(e.target.value)}>
              <option value="Easy">Easy</option>
              <option value="Okay">Okay</option>
              <option value="Difficult">Difficult</option>
            </select>
            <button type="submit" className="btn btn-primary btn-sm">
              <Plus size={14} />
              Add
            </button>
          </form>
        </section>

        {/* Right: Exam Dates & Daily Hours */}
        <div style={{ display: 'grid', gap: '1.15rem' }}>
          <section className="paper-card">
            <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.02rem', fontWeight: 700 }}>Upcoming Exams</h3>
            <div style={{ display: 'grid', gap: '0.5rem', marginBottom: '0.9rem' }}>
              {exams.length === 0 ? (
                <p className="text-muted" style={{ margin: 0, fontSize: '0.86rem' }}>
                  No upcoming exams added yet.
                </p>
              ) : (
                exams.map((ex) => (
                  <div
                    key={ex._id || ex.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.55rem 0.7rem',
                      borderRadius: 8,
                      background: 'var(--bg-paper)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{ex.title}</div>
                      <div className="text-muted" style={{ fontSize: '0.76rem' }}>{ex.date}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <span className="tag-pill tag-blue">in {ex.daysLeft}d</span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => deleteExam(ex._id || ex.id)}
                        aria-label={`Delete ${ex.title}`}
                        title="Delete exam"
                        style={{ padding: '0.25rem', color: 'var(--ink-muted)' }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddExam} style={{ display: 'grid', gap: '0.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '95px 1fr', gap: '0.45rem' }}>
                <select className="paper-select" value={examSubject} onChange={(e) => setExamSubject(e.target.value)}>
                  {(subjects.length > 0 ? subjects : [{ _id: 'default', name: 'GENERAL' }]).map((s) => (
                    <option key={s._id || s.id} value={s.name}>{s.name}</option>
                  ))}
                </select>
                <input
                  className="paper-input"
                  placeholder="Exam title..."
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <input
                  type="date"
                  className="paper-input"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                />
                <button type="submit" className="btn btn-sm">+ Exam</button>
              </div>
            </form>
          </section>

          <section className="paper-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.45rem' }}>
              <strong style={{ fontSize: '0.92rem' }}>Daily Study Hours</strong>
              <span className="font-mono" style={{ fontSize: '0.86rem' }}>{user.dailyStudyHours}h / day</span>
            </div>
            <input
              type="range"
              min="1"
              max="8"
              step="0.5"
              value={user.dailyStudyHours}
              onChange={(e) => setUser((prev) => ({ ...prev, dailyStudyHours: Number(e.target.value) }))}
              style={{ width: '100%', marginBottom: '0.65rem' }}
            />
            <button
              type="button"
              className="btn btn-cobalt btn-sm"
              style={{ width: '100%' }}
              onClick={() => generateBalancedPlan(user.dailyStudyHours)}
            >
              Generate Realistic Plan
            </button>
          </section>
        </div>
      </div>

      <style>{`
        @media (max-width: 920px) {
          .planner-grid { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 680px) {
          .add-task-row { grid-template-columns: 1fr 1fr !important; }
        }
      `}</style>
    </AppLayout>
  );
}
