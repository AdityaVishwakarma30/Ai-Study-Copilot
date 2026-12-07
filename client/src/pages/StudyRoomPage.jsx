import { useState } from 'react';
import { Send, RotateCw } from 'lucide-react';
import AppLayout from '../layouts/AppLayout';
import EmptyState from '../components/EmptyState';
import MaterialSelector, { buildSelectionPayload } from '../components/MaterialSelector';
import api, { getApiErrorMessage } from '../services/api';
import { useStudyUI } from '../context/StudyUIContext';

export default function StudyRoomPage() {
  const { user, materials, selectedMaterialId, showToast } = useStudyUI();

  const [selection, setSelection] = useState({
    selectionMode: selectedMaterialId ? 'single' : 'none',
    materialId: selectedMaterialId || '',
    materialIds: [],
    subjectId: '',
    folderId: '',
  });

  const [topicInput, setTopicInput] = useState('');
  const [mode, setMode] = useState(user.preferredMode || 'Exam-ready');
  const [language, setLanguage] = useState(user.preferredLanguage || 'English');
  const [lengthPref, setLengthPref] = useState('Detailed');
  const [showExtras, setShowExtras] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [explanation, setExplanation] = useState(null);

  const fetchExplanation = async (override = {}) => {
    const chosenMode = override.mode || mode;
    const chosenLang = override.language || language;
    const chosenLen = override.length || lengthPref;
    const activeMat = materials.find((m) => (m._id || m.id) === selection.materialId);
    const enteredTopic = (override.topic ?? topicInput).trim();
    const hasSelectedMaterial = selection.selectionMode !== 'none';
    const chosenTopic = enteredTopic || (hasSelectedMaterial ? (explanation ? 'next' : 'start') : activeMat?.module || activeMat?.title || '');

    if (!chosenTopic) {
      setError('Enter a topic or question, or select an uploaded material first.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await api.post(
        '/ai/explain',
        {
          ...buildSelectionPayload(selection),
          topic: chosenTopic,
          mode: chosenMode,
          language: chosenLang,
          length: chosenLen,
          previousTopic: explanation?.title || '',
        },
        { timeout: 60000 }
      );
      setExplanation(res.data.explanation);
      if (res.data.skippedFiles?.length) {
        showToast(`Skipped unready file(s): ${res.data.skippedFiles.join(', ')}`, 'yellow');
      }
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Could not generate explanation.');
      setError(msg);
      showToast(msg, 'peach');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchExplanation();
  };

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    if (explanation || topicInput.trim()) {
      fetchExplanation({ mode: nextMode });
    }
  };

  const handleLanguageChange = (nextLang) => {
    setLanguage(nextLang);
    if (explanation || topicInput.trim()) {
      fetchExplanation({ language: nextLang });
    }
  };

  const handleLengthChange = (nextLen) => {
    setLengthPref(nextLen);
    if (explanation || topicInput.trim()) {
      fetchExplanation({ length: nextLen });
    }
  };

  return (
    <AppLayout
      title="AI Study Room"
      subtitle="Clear explanations tailored to your pace and language"
    >
      {/* Controls */}
      <section className="paper-card" style={{ marginBottom: '1.25rem', display: 'grid', gap: '0.9rem' }}>
        <MaterialSelector value={selection} onChange={setSelection} allowNone />

        <div>
          <label className="paper-label">Language &amp; Length</label>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <div className="segmented-control">
              {['English', 'Hinglish'].map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => handleLanguageChange(lang)}
                  className={`segmented-option ${language === lang ? 'active' : ''}`}
                >
                  {lang}
                </button>
              ))}
            </div>
            <div className="segmented-control">
              {['Short', 'Detailed'].map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => handleLengthChange(len)}
                  className={`segmented-option ${lengthPref === len ? 'active' : ''}`}
                >
                  {len}
                </button>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <input
            className="paper-input"
            style={{ flex: '1 1 240px' }}
            placeholder="Enter a topic or question (e.g., Normalization 2NF vs 3NF, Deadlock avoidance)..."
            value={topicInput}
            onChange={(e) => setTopicInput(e.target.value)}
          />
          <button type="submit" disabled={loading} className="btn btn-cobalt">
            {loading ? 'Explaining...' : 'Explain'}
            <Send size={14} />
          </button>
        </form>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
          <span className="text-muted" style={{ fontSize: '0.8rem' }}>Explanation depth:</span>
          <div className="segmented-control" role="tablist">
            {['Beginner', 'Exam-ready', 'Deep dive'].map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => handleModeChange(m)}
                className={`segmented-option ${mode === m ? 'active' : ''}`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </section>

      {error && (
        <div
          className="paper-card"
          style={{
            background: 'var(--peach-soft)',
            borderColor: '#e49c79',
            marginBottom: '1.15rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: '0.9rem', color: '#9a3e17' }}>{error}</span>
          <button type="button" className="btn btn-sm" onClick={() => fetchExplanation()}>
            <RotateCw size={14} />
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="paper-card" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
          <div className="font-hand" style={{ fontSize: '1.55rem', marginBottom: '0.25rem' }}>
            Preparing your study sheet...
          </div>
          <p className="text-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            Generating {mode} explanation in {language} using Gemini Flash.
          </p>
        </div>
      ) : !explanation ? (
        <EmptyState
          title="Ready to explain any topic"
          description="Type a concept above (or select one of your uploaded notes) and choose Beginner, Exam-ready, or Deep dive."
          actionLabel="Explain Selected Material"
          onAction={() => fetchExplanation()}
        />
      ) : (
        <article className="ink-card notebook-lines" style={{ padding: '1.75rem' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.75rem',
              marginBottom: '1.15rem',
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: '1.55rem', fontWeight: 800 }}>
                {explanation.title}
              </h2>
              <span className="text-muted" style={{ fontSize: '0.82rem' }}>
                {explanation.subject} · {explanation.materialName} · {explanation.mode} ({explanation.language})
              </span>
            </div>
          </div>

          <p style={{ fontSize: '1.02rem', lineHeight: 1.75, margin: '0 0 1.2rem', maxWidth: '72ch', whiteSpace: 'pre-line' }}>
            {explanation.summary}
          </p>

          {explanation.exampleCode && (
            <div
              style={{
                background: 'var(--bg-inset)',
                border: '1.5px solid var(--border-warm)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.9rem 1.1rem',
                marginBottom: '1.25rem',
              }}
            >
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--blue-cobalt)', marginBottom: '0.2rem' }}>
                {explanation.exampleLabel || 'example'}
              </div>
              <div className="font-mono" style={{ fontSize: '0.88rem', overflowX: 'auto', whiteSpace: 'pre-wrap' }}>
                {explanation.exampleCode}
              </div>
            </div>
          )}

          {(explanation.points?.length > 0 || explanation.pros?.length > 0) && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <h3 className="font-hand" style={{ fontSize: '1.4rem', margin: 0 }}>
                  Key Points &amp; Trade-offs
                </h3>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowExtras((v) => !v)}
                >
                  {showExtras ? 'Hide details' : 'Show details'}
                </button>
              </div>

              {showExtras && (
                <div style={{ display: 'grid', gap: '1rem' }}>
                  {explanation.points?.length > 0 && (
                    <ul style={{ margin: 0, paddingLeft: '1.2rem', display: 'grid', gap: '0.35rem', color: 'var(--ink-secondary)', fontSize: '0.93rem' }}>
                      {explanation.points.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                  )}

                  {(explanation.pros?.length > 0 || explanation.cons?.length > 0) && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.9rem' }}>
                      {explanation.pros?.length > 0 && (
                        <div className="paper-card" style={{ background: 'var(--sage-soft)', padding: '0.85rem 1rem' }}>
                          <strong style={{ fontSize: '0.88rem' }}>Advantages</strong>
                          <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.1rem', fontSize: '0.86rem' }}>
                            {explanation.pros.map((p, i) => (
                              <li key={i}>{p}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {explanation.cons?.length > 0 && (
                        <div className="paper-card" style={{ background: 'var(--peach-soft)', padding: '0.85rem 1rem' }}>
                          <strong style={{ fontSize: '0.88rem' }}>Limitations / Trade-offs</strong>
                          <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.1rem', fontSize: '0.86rem' }}>
                            {explanation.cons.map((c, i) => (
                              <li key={i}>{c}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </article>
      )}
    </AppLayout>
  );
}
