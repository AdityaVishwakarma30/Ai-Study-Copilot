import { useState } from 'react';
import {
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  Bookmark,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import AppLayout from '../layouts/AppLayout';
import EmptyState from '../components/EmptyState';
import MaterialSelector, { buildSelectionPayload } from '../components/MaterialSelector';
import { getApiErrorMessage } from '../services/api';
import { useStudyUI } from '../context/StudyUIContext';

export default function FlashcardsPage() {
  const {
    flashcards,
    setFlashcards,
    subjects,
    selectedMaterialId,
    generateAiFlashcards,
    updateFlashcardDifficulty,
    toggleFlashcardSaved,
    showToast,
  } = useStudyUI();

  const [selection, setSelection] = useState({
    selectionMode: selectedMaterialId ? 'single' : 'none',
    materialId: selectedMaterialId || '',
    materialIds: [],
    subjectId: '',
    folderId: '',
  });

  const [subjectFilter, setSubjectFilter] = useState('All');
  const [difficultOnly, setDifficultOnly] = useState(false);
  const [topicInput, setTopicInput] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const deck = flashcards.filter((fc) => {
    const sub = fc.subjectName || fc.subject;
    const matchSub = subjectFilter === 'All' || sub === subjectFilter;
    const matchDiff = !difficultOnly || fc.difficulty === 'Difficult';
    return matchSub && matchDiff;
  });

  const safeIdx = deck.length ? index % deck.length : 0;
  const current = deck[safeIdx];
  const currentId = current?._id || current?.id;

  const handleGenerate = async (e) => {
    if (e) e.preventDefault();
    setGenerating(true);
    setError('');
    try {
      await generateAiFlashcards({
        ...buildSelectionPayload(selection),
        subject: subjectFilter === 'All' ? subjects[0]?.name || 'GENERAL' : subjectFilter,
        topic: topicInput.trim() || undefined,
        count: 6,
      });
      setTopicInput('');
      setIndex(0);
      setFlipped(false);
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Could not generate flashcards.');
      setError(msg);
      showToast(msg, 'peach');
    } finally {
      setGenerating(false);
    }
  };

  const handleNext = () => {
    setFlipped(false);
    setIndex((prev) => (prev + 1) % Math.max(1, deck.length));
  };

  const handlePrev = () => {
    setFlipped(false);
    setIndex((prev) => (prev - 1 + Math.max(1, deck.length)) % Math.max(1, deck.length));
  };

  const handleShuffle = () => {
    setFlipped(false);
    setFlashcards((prev) => [...prev].sort(() => Math.random() - 0.5));
    setIndex(0);
    showToast('Deck shuffled', 'yellow');
  };

  return (
    <AppLayout
      title="Flashcards"
      subtitle="Generate active-recall cards from your notes and flag difficult concepts"
    >
      <div
        style={{
          maxWidth: 720,
          margin: '0 auto',
          display: 'grid',
          gap: '1.25rem',
        }}
      >
        {/* Generate Bar */}
        <form
          onSubmit={handleGenerate}
          className="paper-card"
          style={{ display: 'grid', gap: '0.75rem' }}
        >
          <MaterialSelector value={selection} onChange={setSelection} allowNone />
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <input
              className="paper-input"
              style={{ flex: '1 1 220px' }}
              placeholder="Topic focus (optional, e.g., 2NF & BCNF)"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
            />
            <button type="submit" disabled={generating} className="btn btn-cobalt btn-sm">
              <Sparkles size={14} />
              {generating ? 'Generating...' : 'Generate Flashcards'}
            </button>
          </div>
        </form>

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
            <button type="button" className="btn btn-sm" onClick={() => handleGenerate()}>
              <RotateCw size={14} />
              Retry
            </button>
          </div>
        )}

        {/* Filter Row */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.65rem',
          }}
        >
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <select
              className="paper-select"
              style={{ width: 'auto', minWidth: 145 }}
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value);
                setIndex(0);
                setFlipped(false);
              }}
            >
              <option value="All">All Subjects</option>
              {subjects.map((s) => (
                <option key={s._id || s.id} value={s.name}>{s.name}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setDifficultOnly((v) => !v);
                setIndex(0);
                setFlipped(false);
              }}
              className={`btn btn-sm ${difficultOnly ? 'btn-peach' : ''}`}
            >
              {difficultOnly ? 'Difficult Only ✓' : 'Revisit Difficult'}
            </button>
          </div>

          {deck.length > 1 && (
            <button type="button" className="btn btn-yellow btn-sm" onClick={handleShuffle}>
              <Shuffle size={14} />
              Shuffle
            </button>
          )}
        </div>

        {!current ? (
          <EmptyState
            title={flashcards.length === 0 ? 'No flashcards yet' : 'No flashcards in this filter'}
            description={
              flashcards.length === 0
                ? 'Select a material or enter a topic above to generate your first flashcard deck.'
                : 'Switch filters to view all your flashcards.'
            }
            actionLabel={flashcards.length === 0 ? undefined : 'Show All Cards'}
            onAction={
              flashcards.length === 0
                ? undefined
                : () => {
                    setSubjectFilter('All');
                    setDifficultOnly(false);
                  }
            }
          />
        ) : (
          <>
            <div
              role="button"
              tabIndex={0}
              onClick={() => setFlipped((f) => !f)}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  setFlipped((f) => !f);
                }
              }}
              className="ink-card"
              style={{
                minHeight: 280,
                padding: '1.75rem',
                background: flipped ? 'var(--sage-soft)' : 'var(--bg-card-pure)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                cursor: 'pointer',
                userSelect: 'none',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="text-muted" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                  {safeIdx + 1} / {deck.length} · {current.subjectName || current.subject} · {current.topic}
                </span>

                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFlashcardSaved(currentId);
                  }}
                >
                  <Bookmark
                    size={15}
                    fill={current.saved ? 'var(--blue-cobalt)' : 'none'}
                    color={current.saved ? 'var(--blue-cobalt)' : 'currentColor'}
                  />
                  {current.saved ? 'Saved' : 'Save'}
                </button>
              </div>

              <div style={{ textAlign: 'center', padding: '1.75rem 0.75rem' }}>
                <div className="font-hand" style={{ fontSize: '1.25rem', color: 'var(--ink-muted)', marginBottom: '0.4rem' }}>
                  {flipped ? 'Answer' : 'Question'}
                </div>
                <div style={{ fontSize: flipped ? '1.12rem' : '1.3rem', fontWeight: flipped ? 500 : 700, lineHeight: 1.5 }}>
                  {flipped ? current.back : current.front}
                </div>
              </div>

              <div className="text-muted" style={{ textAlign: 'center', fontSize: '0.8rem' }}>
                Click card to flip · Rating: <strong>{current.difficulty}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="button" className="btn btn-sm" onClick={handlePrev}>
                  <ChevronLeft size={16} />
                  Prev
                </button>
                <button type="button" className="btn btn-sm" onClick={() => setFlipped((f) => !f)}>
                  <RotateCw size={14} />
                  Flip
                </button>
                <button type="button" className="btn btn-sm" onClick={handleNext}>
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-sage btn-sm"
                  onClick={() => updateFlashcardDifficulty(currentId, 'Easy')}
                >
                  <CheckCircle2 size={14} />
                  Easy
                </button>
                <button
                  type="button"
                  className="btn btn-peach btn-sm"
                  onClick={() => updateFlashcardDifficulty(currentId, 'Difficult')}
                >
                  <AlertCircle size={14} />
                  Difficult
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}
