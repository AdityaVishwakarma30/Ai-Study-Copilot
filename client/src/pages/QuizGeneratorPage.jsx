import { useState, useEffect } from 'react';
import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  RotateCw,
  AlertTriangle,
} from 'lucide-react';
import AppLayout from '../layouts/AppLayout';
import EmptyState from '../components/EmptyState';
import MaterialSelector, { buildSelectionPayload } from '../components/MaterialSelector';
import api, { getApiErrorMessage } from '../services/api';
import { useStudyUI } from '../context/StudyUIContext';
import './QuizGeneratorPage.css';

const LETTERS = ['A', 'B', 'C', 'D'];
const COUNTS = [5, 10, 15, 20];
const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

export default function QuizGeneratorPage() {
  const { materials, selectedMaterialId, setUploadModalOpen, showToast } = useStudyUI();

  const [selection, setSelection] = useState({
    selectionMode: 'single',
    materialId: selectedMaterialId || materials[0]?._id || materials[0]?.id || '',
    materialIds: [],
    subjectId: '',
    folderId: '',
  });
  const [difficulty, setDifficulty] = useState('Medium');
  const [questionCount, setQuestionCount] = useState(5);

  const [view, setView] = useState('setup'); // 'setup' | 'active' | 'result'
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [insufficientMsg, setInsufficientMsg] = useState('');

  const [quiz, setQuiz] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [resultData, setResultData] = useState(null);
  const [attempts, setAttempts] = useState([]);

  useEffect(() => {
    let active = true;
    api
      .get('/quizzes/attempts')
      .then((res) => {
        if (active) setAttempts(res.data.attempts || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleGenerateQuiz = async (e) => {
    if (e) e.preventDefault();
    const payload = buildSelectionPayload(selection);
    if (!payload.materialId && !(payload.materialIds?.length) && !payload.folderId && !payload.subjectId) {
      setError('Please select a file, multiple files, or a folder first.');
      return;
    }

    setLoading(true);
    setError('');
    setInsufficientMsg('');

    try {
      const res = await api.post(
        '/quizzes/generate',
        {
          ...payload,
          difficulty,
          questionCount,
        },
        { timeout: 60000 }
      );

      if (res.data.insufficientContent) {
        setInsufficientMsg(
          res.data.message ||
            'Your selected material does not contain enough information to generate this quiz.'
        );
        return;
      }

      const created = res.data.quiz;
      setQuiz(created);
      setAnswers(new Array(created.questions.length).fill(null));
      setCurrentIdx(0);
      setResultData(null);
      setView('active');
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to generate quiz.');
      setError(msg);
      showToast(msg, 'peach');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (optionIdx) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[currentIdx] = optionIdx;
      return next;
    });
  };

  const handleSubmitQuiz = async () => {
    if (!quiz) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post(`/quizzes/${quiz._id}/submit`, { answers });
      setResultData({
        attempt: res.data.attempt,
        review: res.data.review,
      });
      setAttempts((prev) => [res.data.attempt, ...prev]);
      setView('result');
      showToast(`Quiz submitted — Score: ${res.data.attempt.scorePercent}%`, 'sage');
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Could not submit quiz.');
      setError(msg);
      showToast(msg, 'peach');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetrySameQuiz = () => {
    if (!quiz) return;
    setAnswers(new Array(quiz.questions.length).fill(null));
    setCurrentIdx(0);
    setResultData(null);
    setView('active');
  };

  const currentQuestion = quiz?.questions?.[currentIdx];
  const answeredCount = answers.filter((a) => a !== null && a !== undefined).length;

  return (
    <AppLayout
      title="AI Quiz Generator"
      subtitle="Practice MCQs generated strictly from your uploaded study materials"
    >
      {materials.length === 0 ? (
        <EmptyState
          title="Upload notes to generate a quiz"
          description="AI Quiz Generator creates MCQs strictly from your uploaded PDFs, DOCX, or PPTX notes."
          actionLabel="Upload Notes"
          onAction={() => setUploadModalOpen(true)}
        />
      ) : (
        <div className="quiz-container">
          {error && (
            <div
              className="paper-card"
              style={{
                background: 'var(--peach-soft)',
                borderColor: '#e49c79',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
              }}
            >
              <span style={{ fontSize: '0.88rem', color: '#9a3e17' }}>{error}</span>
              {view === 'setup' && (
                <button type="button" className="btn btn-sm" onClick={() => handleGenerateQuiz()}>
                  <RotateCw size={14} />
                  Retry
                </button>
              )}
            </div>
          )}

          {/* VIEW 1: SETUP */}
          {view === 'setup' && (
            <>
              <form onSubmit={handleGenerateQuiz} className="ink-card" style={{ display: 'grid', gap: '1rem' }}>
                <MaterialSelector value={selection} onChange={setSelection} />

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem' }}>
                  <div>
                    <label className="paper-label">Difficulty</label>
                    <div className="segmented-control" style={{ width: '100%' }}>
                      {DIFFICULTIES.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDifficulty(d)}
                          className={`segmented-option ${difficulty === d ? 'active' : ''}`}
                          style={{ flex: 1 }}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="paper-label">Number of Questions</label>
                    <select
                      className="paper-select"
                      value={questionCount}
                      onChange={(e) => setQuestionCount(Number(e.target.value))}
                    >
                      {COUNTS.map((c) => (
                        <option key={c} value={c}>
                          {c} Questions
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="paper-label">Question Type</label>
                    <input className="paper-input" value="MCQ (4 Options)" readOnly />
                  </div>
                </div>

                {insufficientMsg && (
                  <div
                    className="paper-card"
                    style={{ background: 'var(--yellow-soft)', borderColor: '#d4b830', padding: '0.85rem 1rem' }}
                  >
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.88rem' }}>
                      <AlertTriangle size={15} />
                      Not Enough Content in Notes
                    </strong>
                    <p style={{ margin: '0.25rem 0 0', fontSize: '0.86rem' }}>{insufficientMsg}</p>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" disabled={loading} className="btn btn-cobalt">
                    <Sparkles size={15} />
                    {loading ? 'Analyzing Notes & Building Quiz...' : 'Generate Quiz'}
                  </button>
                </div>
              </form>

              {/* Past Quiz Attempts */}
              <section className="paper-card">
                <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.02rem', fontWeight: 700 }}>
                  Recent Quiz Attempts
                </h3>
                {attempts.length === 0 ? (
                  <p className="text-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                    No quiz attempts yet. Generate a quiz above to test your understanding!
                  </p>
                ) : (
                  <div style={{ display: 'grid', gap: '0.55rem' }}>
                    {attempts.slice(0, 5).map((att) => (
                      <div
                        key={att._id}
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.5rem',
                          padding: '0.55rem 0.7rem',
                          borderRadius: 8,
                          background: 'var(--bg-paper)',
                          border: '1px solid var(--border-warm)',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                            {att.materialName} · {att.difficulty}
                          </div>
                          <div className="text-muted" style={{ fontSize: '0.76rem' }}>
                            {att.correctCount}/{att.totalQuestions} correct
                            {att.weakTopics?.length > 0 ? ` · Weak: ${att.weakTopics.join(', ')}` : ''}
                          </div>
                        </div>
                        <span className={`tag-pill ${att.scorePercent >= 70 ? 'tag-sage' : 'tag-peach'}`}>
                          {att.scorePercent}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {/* VIEW 2: ACTIVE QUIZ (ONE QUESTION AT A TIME) */}
          {view === 'active' && currentQuestion && (
            <section className="ink-card" style={{ display: 'grid', gap: '1.15rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span className="font-mono" style={{ fontSize: '0.86rem', fontWeight: 700 }}>
                  Question {currentIdx + 1} of {quiz.questions.length}
                </span>
                <div style={{ display: 'flex', gap: '0.45rem' }}>
                  <span className="tag-pill tag-blue">{quiz.difficulty}</span>
                  <span className="tag-pill tag-yellow">{currentQuestion.topic}</span>
                </div>
              </div>

              <h2 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 700, lineHeight: 1.45 }}>
                {currentQuestion.question}
              </h2>

              <div style={{ display: 'grid', gap: '0.6rem' }}>
                {currentQuestion.options.map((opt, idx) => {
                  const isSelected = answers[currentIdx] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectOption(idx)}
                      className={`quiz-option-btn ${isSelected ? 'selected' : ''}`}
                    >
                      <span className="quiz-option-letter">{LETTERS[idx]}</span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div
                style={{
                  borderTop: '1px solid var(--border-warm)',
                  paddingTop: '0.9rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.6rem',
                }}
              >
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    disabled={currentIdx === 0}
                    className="btn btn-sm"
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  >
                    <ChevronLeft size={15} />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={currentIdx === quiz.questions.length - 1}
                    className="btn btn-sm"
                    onClick={() => setCurrentIdx((i) => Math.min(quiz.questions.length - 1, i + 1))}
                  >
                    Next
                    <ChevronRight size={15} />
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                    {answeredCount}/{quiz.questions.length} answered
                  </span>
                  <button
                    type="button"
                    disabled={submitting}
                    className="btn btn-cobalt btn-sm"
                    onClick={handleSubmitQuiz}
                  >
                    {submitting ? 'Submitting...' : 'Submit Quiz'}
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* VIEW 3: RESULT & PERFORMANCE */}
          {view === 'result' && resultData && (
            <>
              <section className="ink-card" style={{ display: 'grid', gap: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div>
                    <span className="font-hand" style={{ fontSize: '1.35rem', color: 'var(--blue-cobalt)' }}>
                      Quiz Complete · {quiz.materialName}
                    </span>
                    <h2 style={{ margin: '0.1rem 0 0', fontSize: '1.5rem', fontWeight: 800 }}>
                      Score: {resultData.attempt.scorePercent}% ({resultData.attempt.correctCount}/
                      {resultData.attempt.totalQuestions})
                    </h2>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-yellow btn-sm" onClick={handleRetrySameQuiz}>
                      <RotateCw size={14} />
                      Retry Quiz
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setView('setup');
                        setResultData(null);
                      }}
                    >
                      <Sparkles size={14} />
                      Generate Another Quiz
                    </button>
                  </div>
                </div>

                <div className="quiz-stats-grid">
                  <div className="paper-card" style={{ background: 'var(--blue-soft)', padding: '0.85rem 1rem' }}>
                    <div className="text-muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>Score</div>
                    <div style={{ fontSize: '1.55rem', fontWeight: 800 }}>{resultData.attempt.scorePercent}%</div>
                  </div>
                  <div className="paper-card" style={{ background: 'var(--sage-soft)', padding: '0.85rem 1rem' }}>
                    <div className="text-muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>Correct</div>
                    <div style={{ fontSize: '1.55rem', fontWeight: 800 }}>{resultData.attempt.correctCount}</div>
                  </div>
                  <div className="paper-card" style={{ background: 'var(--peach-soft)', padding: '0.85rem 1rem' }}>
                    <div className="text-muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>Incorrect</div>
                    <div style={{ fontSize: '1.55rem', fontWeight: 800 }}>{resultData.attempt.incorrectCount}</div>
                  </div>
                </div>

                {resultData.attempt.weakTopics?.length > 0 ? (
                  <div className="paper-card" style={{ background: 'var(--peach-soft)', padding: '0.85rem 1rem' }}>
                    <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: '0.4rem' }}>
                      Weak Topics Identified (Where mistakes occurred):
                    </strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                      {resultData.attempt.mistakeTopics.map((mt) => (
                        <span key={mt.topic} className="tag-pill tag-peach">
                          {mt.topic} ({mt.count} missed)
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="paper-card" style={{ background: 'var(--sage-soft)', padding: '0.85rem 1rem', fontWeight: 600, fontSize: '0.9rem', color: '#147a40' }}>
                    Great job — no weak topics detected in this attempt!
                  </div>
                )}
              </section>

              {/* Answer Review List */}
              <section className="paper-card" style={{ display: 'grid', gap: '0.9rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700 }}>
                  Answer Review &amp; Explanations
                </h3>
                {resultData.review.map((item, i) => (
                  <div
                    key={i}
                    style={{
                      padding: '0.95rem 1rem',
                      borderRadius: 'var(--radius-sm)',
                      border: `1.5px solid ${item.isCorrect ? '#9ed7b0' : '#ebb092'}`,
                      background: item.isCorrect ? 'var(--sage-soft)' : 'var(--peach-soft)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.35rem' }}>
                      <span className="tag-pill tag-yellow">{item.topic}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', fontWeight: 700 }}>
                        {item.isCorrect ? (
                          <>
                            <CheckCircle2 size={15} color="var(--green-check)" /> Correct
                          </>
                        ) : (
                          <>
                            <XCircle size={15} color="#b71c1c" /> Incorrect
                          </>
                        )}
                      </span>
                    </div>

                    <div style={{ fontWeight: 700, marginBottom: '0.4rem', fontSize: '0.95rem' }}>
                      {i + 1}. {item.question}
                    </div>

                    <div style={{ fontSize: '0.86rem', marginBottom: '0.35rem' }}>
                      <strong>Your answer:</strong>{' '}
                      {item.selectedIndex >= 0
                        ? `${LETTERS[item.selectedIndex]}. ${item.options[item.selectedIndex]}`
                        : 'Not answered'}
                      {!item.isCorrect && (
                        <>
                          {' · '}
                          <strong>Correct answer:</strong>{' '}
                          {LETTERS[item.correctIndex]}. {item.options[item.correctIndex]}
                        </>
                      )}
                    </div>

                    <div style={{ fontSize: '0.85rem', color: 'var(--ink-secondary)' }}>
                      <strong>Explanation:</strong> {item.explanation}
                    </div>
                  </div>
                ))}
              </section>
            </>
          )}
        </div>
      )}
    </AppLayout>
  );
}
