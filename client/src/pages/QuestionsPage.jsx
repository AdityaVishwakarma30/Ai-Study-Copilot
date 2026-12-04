import { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp, Copy, Sparkles, RotateCw } from 'lucide-react';
import AppLayout from '../layouts/AppLayout';
import EmptyState from '../components/EmptyState';
import MaterialSelector, { buildSelectionPayload } from '../components/MaterialSelector';
import api, { getApiErrorMessage } from '../services/api';
import { useStudyUI } from '../context/StudyUIContext';

const QUESTION_TYPES = [
  'All',
  'Short-answer',
  'Long-answer',
  'Definition',
  'Conceptual',
  'Exam-oriented',
];

export default function QuestionsPage() {
  const { subjects, selectedMaterialId, showToast } = useStudyUI();
  const [selection, setSelection] = useState({
    selectionMode: selectedMaterialId ? 'single' : 'none',
    materialId: selectedMaterialId || '',
    materialIds: [],
    subjectId: '',
    folderId: '',
  });
  const [subject, setSubject] = useState(subjects[0]?.name || 'GENERAL');
  const [topicInput, setTopicInput] = useState('');
  const [questionType, setQuestionType] = useState('All');
  const [count, setCount] = useState(5);

  const [questionSets, setQuestionSets] = useState([]);
  const [activeSet, setActiveSet] = useState(null);
  const [openIds, setOpenIds] = useState({ 0: true });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/ai/questions')
      .then((res) => {
        if (!active) return;
        const sets = res.data.questionSets || [];
        setQuestionSets(sets);
        if (sets[0]) setActiveSet(sets[0]);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleGenerate = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post(
        '/ai/questions',
        {
          ...buildSelectionPayload(selection),
          subject,
          topic: topicInput.trim() || undefined,
          questionType,
          count,
        },
        { timeout: 60000 }
      );
      const created = res.data.questionSet;
      setQuestionSets((prev) => [created, ...prev]);
      setActiveSet(created);
      setOpenIds({ 0: true });
      showToast(`Generated ${created.questions.length} exam questions`, 'sage');
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to generate questions.');
      setError(msg);
      showToast(msg, 'peach');
    } finally {
      setLoading(false);
    }
  };

  const toggleOutline = (idx) => {
    setOpenIds((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleCopyAll = async () => {
    const list = activeSet?.questions || [];
    if (list.length === 0) return;
    const text = list
      .map((q, i) => `${i + 1}. [${q.marks} · ${q.type}] ${q.question}\n   Outline: ${q.answerOutline}`)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied questions', 'sage');
    } catch {
      showToast('Copy unavailable', 'peach');
    }
  };

  return (
    <AppLayout
      title="Important Questions"
      subtitle="Written-exam questions generated from your syllabus and notes"
    >
      <form onSubmit={handleGenerate} className="paper-card" style={{ marginBottom: '1.25rem', display: 'grid', gap: '0.85rem' }}>
        <MaterialSelector value={selection} onChange={setSelection} allowNone />

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.75rem' }}>
          <div>
            <label className="paper-label">Subject</label>
            <select
              className="paper-select"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            >
              {(subjects.length > 0 ? subjects : [{ _id: 'g', name: 'GENERAL' }]).map((s) => (
                <option key={s._id || s.id} value={s.name}>{s.name}</option>
              ))}
              <option value="GENERAL">GENERAL</option>
            </select>
          </div>

          <div>
            <label className="paper-label">Topic / Unit</label>
            <input
              className="paper-input"
              placeholder="e.g., Normalization & BCNF"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
            />
          </div>

          <div>
            <label className="paper-label">Count</label>
            <select
              className="paper-select"
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            >
              {[3, 5, 8, 10].map((n) => (
                <option key={n} value={n}>{n} Questions</option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.65rem' }}>
          <div className="segmented-control">
            {QUESTION_TYPES.map((qt) => (
              <button
                key={qt}
                type="button"
                onClick={() => setQuestionType(qt)}
                className={`segmented-option ${questionType === qt ? 'active' : ''}`}
              >
                {qt}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {activeSet && (
              <button type="button" className="btn btn-sm" onClick={handleCopyAll}>
                <Copy size={14} />
                Copy
              </button>
            )}
            <button type="submit" disabled={loading} className="btn btn-cobalt btn-sm">
              <Sparkles size={14} />
              {loading ? 'Generating...' : 'Generate Questions'}
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div
          className="paper-card"
          style={{
            background: 'var(--peach-soft)',
            borderColor: '#e49c79',
            marginBottom: '1.1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <span style={{ fontSize: '0.9rem', color: '#9a3e17' }}>{error}</span>
          <button type="button" className="btn btn-sm" onClick={() => handleGenerate()}>
            <RotateCw size={14} />
            Retry
          </button>
        </div>
      )}

      {questionSets.length > 1 && (
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          {questionSets.slice(0, 5).map((s) => (
            <button
              key={s._id}
              type="button"
              onClick={() => setActiveSet(s)}
              className={`btn btn-sm ${activeSet?._id === s._id ? 'btn-yellow' : ''}`}
            >
              {s.subjectName} · {s.topic}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="paper-card" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
          <div className="font-hand" style={{ fontSize: '1.5rem' }}>
            Drafting important exam questions...
          </div>
        </div>
      ) : !activeSet ? (
        <EmptyState
          title="No question sets generated yet"
          description="Select a material or enter a topic above, then click Generate Questions."
        />
      ) : (
        <div className="ink-card notebook-lines" style={{ display: 'grid', gap: '0.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>
              {activeSet.subjectName} · {activeSet.topic}
            </h2>
            <span className="text-muted" style={{ fontSize: '0.8rem' }}>
              {activeSet.questions.length} written questions
            </span>
          </div>

          {activeSet.questions.map((q, idx) => {
            const isOpen = !!openIds[idx];
            return (
              <div
                key={idx}
                style={{
                  padding: '0.9rem 1rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1.5px solid var(--border-warm)',
                  background: 'var(--bg-card-pure)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                  <div>
                    <div className="text-muted" style={{ fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.2rem' }}>
                      {q.type} · {q.marks}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>
                      {idx + 1}. {q.question}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => toggleOutline(idx)}
                  >
                    {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    <span>{isOpen ? 'Hide' : 'Outline'}</span>
                  </button>
                </div>

                {isOpen && q.answerOutline && (
                  <div
                    style={{
                      marginTop: '0.65rem',
                      padding: '0.6rem 0.85rem',
                      background: 'var(--bg-paper)',
                      borderRadius: 8,
                      fontSize: '0.87rem',
                      color: 'var(--ink-secondary)',
                    }}
                  >
                    <strong>Answer outline:</strong> {q.answerOutline}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
}
