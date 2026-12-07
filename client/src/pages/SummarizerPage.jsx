import { useState } from 'react';
import { Copy, Download, Check, Sparkles, RotateCw } from 'lucide-react';
import AppLayout from '../layouts/AppLayout';
import EmptyState from '../components/EmptyState';
import MaterialSelector, { buildSelectionPayload } from '../components/MaterialSelector';
import api, { getApiErrorMessage } from '../services/api';
import { useStudyUI } from '../context/StudyUIContext';

const SUMMARY_MODES = [
  { id: 'short', label: 'Short' },
  { id: 'detailed', label: 'Detailed' },
  { id: 'unitWise', label: 'Unit-wise' },
  { id: 'definitions', label: 'Key Definitions' },
  { id: 'revisionPoints', label: 'Revision Notes' },
  { id: 'topicBreakdown', label: 'Topic Breakdown' },
];

export default function SummarizerPage() {
  const { user, materials, selectedMaterialId, setUploadModalOpen, showToast } = useStudyUI();
  const [selection, setSelection] = useState({
    selectionMode: 'single',
    materialId: selectedMaterialId || materials[0]?._id || materials[0]?.id || '',
    materialIds: [],
    subjectId: '',
    folderId: '',
  });
  const [summaryType, setSummaryType] = useState('short');
  const [language, setLanguage] = useState(
    user.preferredLanguage === 'Hinglish' ? 'Hinglish' : 'English'
  );
  const [summaryDoc, setSummaryDoc] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const activeMat = materials.find((m) => (m._id || m.id) === selection.materialId) || materials[0];

  const generateSummary = async (typeOverride, forceRegenerate = false, langOverride) => {
    const targetType = typeOverride || summaryType;
    const targetLang = langOverride || language;
    const payload = buildSelectionPayload(selection);
    if (!payload.materialId && !(payload.materialIds?.length) && !payload.folderId && !payload.subjectId) {
      setError('Please select a file, multiple files, or a folder first.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await api.post(
        '/ai/summarize',
        {
          ...payload,
          summaryType: targetType,
          language: targetLang,
          forceRegenerate,
        },
        { timeout: 60000 }
      );
      setSummaryDoc(res.data.summary);
      if (res.data.skippedFiles?.length) {
        showToast(`Skipped unready file(s): ${res.data.skippedFiles.join(', ')}`, 'yellow');
      } else if (res.data.cached) {
        showToast('Loaded saved summary', 'blue');
      } else {
        showToast('Generated fresh summary', 'sage');
      }
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to summarize document.');
      setError(msg);
      showToast(msg, 'peach');
    } finally {
      setLoading(false);
    }
  };

  const getPlainText = () => {
    if (!summaryDoc?.content) return '';
    const c = summaryDoc.content;
    if (c.text) return c.text;
    if (c.points) return c.points.map((p, i) => `${i + 1}. ${p}`).join('\n');
    if (c.items) {
      return c.items
        .map((item) => (item.term ? `- ${item.term}: ${item.def}` : `## ${item.unit}\n${item.summary}`))
        .join('\n\n');
    }
    return '';
  };

  const handleCopy = async () => {
    const text = getPlainText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      showToast('Copied summary', 'sage');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Copy unavailable', 'peach');
    }
  };

  const handleDownload = () => {
    const text = getPlainText();
    if (!text) return;
    const content = `# ${activeMat?.fileName || 'Notes'} — ${summaryType} summary\n\n${text}\n`;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeMat?.subject || 'notes').toLowerCase()}-summary.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded .md summary', 'blue');
  };

  return (
    <AppLayout
      title="Notes Summarizer"
      subtitle="Turn long chapters into concise revision sheets"
    >
      {materials.length === 0 ? (
        <EmptyState
          title="No study materials uploaded yet"
          description="Upload a PDF, DOCX, or PPTX in My Materials to generate AI summaries."
          actionLabel="Upload Notes"
          onAction={() => setUploadModalOpen(true)}
        />
      ) : (
        <>
          <section
            className="paper-card"
            style={{
              marginBottom: '1.25rem',
              display: 'grid',
              gap: '0.85rem',
            }}
          >
            <MaterialSelector
              value={selection}
              onChange={(next) => {
                setSelection(next);
                setSummaryDoc(null);
              }}
            />

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem' }}>
                <div className="segmented-control">
                  {SUMMARY_MODES.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setSummaryType(tab.id);
                        generateSummary(tab.id, false);
                      }}
                      className={`segmented-option ${summaryType === tab.id ? 'active' : ''}`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="segmented-control">
                  {['English', 'Hinglish'].map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => {
                        setLanguage(lang);
                        if (summaryDoc) {
                          generateSummary(summaryType, false, lang);
                        }
                      }}
                      className={`segmented-option ${language === lang ? 'active' : ''}`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={loading}
                className="btn btn-cobalt btn-sm"
                onClick={() => generateSummary(summaryType, true)}
              >
                <Sparkles size={14} />
                {loading ? 'Summarizing...' : 'Generate Summary'}
              </button>
            </div>
          </section>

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
              <button type="button" className="btn btn-sm" onClick={() => generateSummary(summaryType, true)}>
                <RotateCw size={14} />
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="paper-card" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
              <div className="font-hand" style={{ fontSize: '1.5rem' }}>
                Summarizing {activeMat?.fileName}...
              </div>
            </div>
          ) : !summaryDoc ? (
            <EmptyState
              title="Choose a summary format"
              description={`Select a mode above or click Generate Summary to summarize ${activeMat?.fileName}.`}
              actionLabel="Generate Short Summary"
              onAction={() => generateSummary('short', false)}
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
                  paddingBottom: '0.8rem',
                  borderBottom: '1.5px solid var(--border-warm)',
                }}
              >
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>
                    {SUMMARY_MODES.find((m) => m.id === summaryDoc.summaryType)?.label || 'Summary'}
                  </h2>
                  <span className="text-muted" style={{ fontSize: '0.82rem' }}>
                    {activeMat?.fileName}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="button" className="btn btn-sm" onClick={handleCopy}>
                    {copied ? <Check size={14} color="var(--green-check)" /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={handleDownload}>
                    <Download size={14} />
                    Download .md
                  </button>
                </div>
              </div>

              {summaryDoc.content?.text && (
                <div style={{ fontSize: '0.98rem', lineHeight: 1.75, whiteSpace: 'pre-line', maxWidth: '72ch' }}>
                  {summaryDoc.content.text}
                </div>
              )}

              {summaryDoc.content?.points && (
                <ul style={{ margin: 0, paddingLeft: '1.3rem', display: 'grid', gap: '0.6rem' }}>
                  {summaryDoc.content.points.map((point, i) => (
                    <li key={i} style={{ fontSize: '0.96rem' }}>
                      <span className="marker-sage">{point}</span>
                    </li>
                  ))}
                </ul>
              )}

              {summaryDoc.content?.items && (
                <div style={{ display: 'grid', gap: '0.8rem' }}>
                  {summaryDoc.content.items.map((item, i) =>
                    item.term ? (
                      <div key={i} className="paper-card" style={{ background: 'var(--yellow-soft)' }}>
                        <strong style={{ display: 'block', marginBottom: '0.15rem' }}>{item.term}</strong>
                        <span style={{ fontSize: '0.92rem' }}>{item.def}</span>
                      </div>
                    ) : (
                      <div key={i} className="paper-card" style={{ background: 'var(--bg-paper)' }}>
                        <strong style={{ display: 'block', marginBottom: '0.25rem', color: 'var(--blue-cobalt)' }}>
                          {item.unit}
                        </strong>
                        <p style={{ margin: 0, fontSize: '0.92rem' }}>{item.summary}</p>
                      </div>
                    )
                  )}
                </div>
              )}
            </article>
          )}
        </>
      )}
    </AppLayout>
  );
}
