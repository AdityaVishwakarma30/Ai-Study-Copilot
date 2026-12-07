import { useState, useEffect } from 'react';
import { Send, FileText, AlertCircle, Plus, RotateCw, PlayCircle, ExternalLink, UploadCloud } from 'lucide-react';
import AppLayout from '../layouts/AppLayout';
import EmptyState from '../components/EmptyState';
import MaterialSelector, { buildSelectionPayload } from '../components/MaterialSelector';
import api, { getApiErrorMessage } from '../services/api';
import { useStudyUI } from '../context/StudyUIContext';

const QUICK_PROMPTS = [
  'Summarize the key concepts in these notes.',
  'Explain this topic in Hinglish and suggest YouTube videos.',
  'Give me a short answer for 5 marks.',
  'Suggest good YouTube playlists for this subject.',
];

export default function ChatNotesPage() {
  const { materials, selectedMaterialId, openUploadModal, showToast } = useStudyUI();
  const [scope, setScope] = useState('selected');
  const [selection, setSelection] = useState({
    selectionMode: 'single',
    materialId: selectedMaterialId || materials[0]?._id || materials[0]?.id || '',
    materialIds: [],
    subjectId: '',
    folderId: '',
  });
  const [sessionId, setSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [error, setError] = useState('');
  const [lastFailedQuestion, setLastFailedQuestion] = useState('');

  useEffect(() => {
    let active = true;
    async function loadLatestSession() {
      try {
        const res = await api.get('/chat/sessions');
        const sessions = res.data.sessions || [];
        if (active && sessions[0]) {
          const msgRes = await api.get(`/chat/sessions/${sessions[0]._id}/messages`);
          if (!active) return;
          setSessionId(sessions[0]._id);
          setScope(sessions[0].scope || 'selected');
          setMessages(msgRes.data.messages || []);
        }
      } catch {
        // Fresh user with no chat sessions yet
      }
    }
    loadLatestSession();
    return () => {
      active = false;
    };
  }, []);

  const handleNewChat = () => {
    setSessionId(null);
    setMessages([]);
    setShowSuggestions(false);
    setError('');
    setLastFailedQuestion('');
  };

  const sendQuestion = async (textToSend) => {
    const q = textToSend.trim();
    if (!q || sending) return;

    setSending(true);
    setShowSuggestions(false);
    setError('');
    setLastFailedQuestion(q);

    try {
      const payload = scope === 'selected' ? buildSelectionPayload(selection) : {};
      const res = await api.post(
        '/chat/ask',
        {
          question: q,
          sessionId: sessionId || undefined,
          scope,
          ...payload,
        },
        { timeout: 60000 }
      );

      setSessionId(res.data.session?._id || sessionId);
      setMessages((prev) => [...prev, res.data.userMessage, res.data.assistantMessage]);
      setInput('');
      setLastFailedQuestion('');
      setShowSuggestions(true);
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to get an answer from your notes.');
      setError(msg);
      showToast(msg, 'peach');
    } finally {
      setSending(false);
    }
  };

  return (
    <AppLayout
      title="Ask My Notes"
      subtitle="Grounded Q&A with page citations and YouTube learning recommendations"
    >
      {materials.length === 0 ? (
        <EmptyState
          title="Add material to My Materials"
          description="Ask Notes answers from files and folders saved in My Materials. Upload a PDF, DOCX, or PPTX to get started."
          actionLabel="Upload Notes"
          onAction={() => openUploadModal()}
        />
      ) : (
        <>
          {/* Scope & Universal Material Selector */}
          <div
            className="paper-card"
            style={{
              padding: '0.95rem 1.15rem',
              marginBottom: '1rem',
              display: 'grid',
              gap: '0.85rem',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
              <div className="segmented-control">
                <button
                  type="button"
                  onClick={() => setScope('selected')}
                  className={`segmented-option ${scope === 'selected' ? 'active' : ''}`}
                >
                  Select File / Folder
                </button>
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`segmented-option ${scope === 'all' ? 'active' : ''}`}
                >
                  All My Notes ({materials.length})
                </button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                <button type="button" className="btn btn-sm" onClick={() => openUploadModal()}>
                  <UploadCloud size={14} />
                  Upload File
                </button>
                <button type="button" className="btn btn-sm" onClick={handleNewChat}>
                  <Plus size={14} />
                  New Chat
                </button>
              </div>
            </div>

            {scope === 'selected' && (
              <MaterialSelector value={selection} onChange={setSelection} />
            )}
          </div>

          {error && (
            <div
              className="paper-card"
              style={{
                background: 'var(--peach-soft)',
                borderColor: '#e49c79',
                marginBottom: '0.9rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
              }}
            >
              <span style={{ fontSize: '0.88rem', color: '#9a3e17' }}>{error}</span>
              {lastFailedQuestion && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => sendQuestion(lastFailedQuestion)}
                >
                  <RotateCw size={14} />
                  Retry
                </button>
              )}
            </div>
          )}

          {/* Chat Card */}
          <section className="ink-card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 500 }}>
            <div
              style={{
                flex: 1,
                padding: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.95rem',
                overflowY: 'auto',
                maxHeight: 520,
              }}
            >
              {messages.length === 0 ? (
                <div style={{ margin: 'auto', textAlign: 'center', maxWidth: 440, padding: '2rem 1rem' }}>
                  <div className="font-hand" style={{ fontSize: '1.6rem', marginBottom: '0.25rem' }}>
                    Ask your notes or request YouTube videos
                  </div>
                  <p className="text-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
                    Ask a concept question from your selected folder/files, or ask for beginner-friendly YouTube playlists &amp; tutorials.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={msg._id || msg.id}
                      style={{
                        alignSelf: isUser ? 'flex-end' : 'flex-start',
                        maxWidth: '85%',
                        background: isUser
                          ? 'var(--blue-soft)'
                          : msg.foundInNotes === false
                          ? 'var(--peach-soft)'
                          : 'var(--bg-paper)',
                        border: '1.5px solid var(--border-warm)',
                        borderRadius: 'var(--radius-md)',
                        padding: '0.9rem 1.05rem',
                      }}
                    >
                      {msg.foundInNotes === false && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', fontWeight: 700, color: '#9a3e17', marginBottom: '0.3rem' }}>
                          <AlertCircle size={14} />
                          Not found in your uploaded notes
                        </div>
                      )}

                      <div style={{ fontSize: '0.92rem', whiteSpace: 'pre-line', lineHeight: 1.6 }}>
                        {msg.content || msg.text}
                      </div>

                      {msg.sources?.length > 0 && (
                        <div style={{ marginTop: '0.6rem', display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                          {msg.sources.map((src, i) => (
                            <span key={i} className="tag-pill tag-sage">
                              <FileText size={12} />
                              {src.documentName} · p.{src.pageNumber}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Recommended Learning Resources (YouTube) */}
                      {msg.recommendations?.length > 0 && (
                        <div style={{ marginTop: '0.85rem', paddingTop: '0.75rem', borderTop: '1px dashed var(--border-warm)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, fontSize: '0.84rem', marginBottom: '0.55rem' }}>
                            <PlayCircle size={16} color="#dc2626" />
                            <span>Recommended Learning Resources</span>
                          </div>
                          <div style={{ display: 'grid', gap: '0.55rem' }}>
                            {msg.recommendations.map((rec, idx) => (
                              <a
                                key={idx}
                                href={rec.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.75rem',
                                  padding: '0.55rem 0.7rem',
                                  borderRadius: 10,
                                  border: '1.5px solid var(--border-warm)',
                                  background: 'var(--bg-card-pure)',
                                }}
                              >
                                {rec.thumbnail && (
                                  <img
                                    src={rec.thumbnail}
                                    alt={rec.title}
                                    style={{ width: 96, height: 56, objectFit: 'cover', borderRadius: 6, flexShrink: 0, border: '1px solid var(--border-warm)' }}
                                  />
                                )}
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ fontWeight: 700, fontSize: '0.86rem', lineHeight: 1.3 }}>
                                    {rec.title}
                                  </div>
                                  <div className="text-muted" style={{ fontSize: '0.76rem', marginTop: '0.15rem' }}>
                                    {rec.channelName} · {rec.language} · {rec.type}
                                  </div>
                                  {rec.description && (
                                    <div className="text-secondary" style={{ fontSize: '0.78rem', marginTop: '0.15rem' }}>
                                      {rec.description}
                                    </div>
                                  )}
                                </div>
                                <span className="btn btn-sm btn-yellow" style={{ flexShrink: 0 }}>
                                  Watch
                                  <ExternalLink size={12} />
                                </span>
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {sending && (
                <div
                  style={{
                    alignSelf: 'flex-start',
                    background: 'var(--bg-paper)',
                    border: '1.5px solid var(--border-warm)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.75rem 1rem',
                    fontSize: '0.88rem',
                    color: 'var(--ink-muted)',
                  }}
                >
                  Searching your notes and preparing a response...
                </div>
              )}
            </div>

            {/* Input + Post-Answer Follow-up Suggestions */}
            <div style={{ padding: '0.85rem 1.15rem', borderTop: '1.5px solid var(--border-warm)', background: 'var(--bg-paper)' }}>
              {showSuggestions && !sending && messages.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    marginBottom: '0.65rem',
                    padding: '0.55rem 0.7rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1.5px solid var(--border-warm)',
                    background: 'var(--bg-card-pure)',
                  }}
                >
                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', flex: 1 }}>
                    {QUICK_PROMPTS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        disabled={sending}
                        className="btn btn-ghost btn-sm"
                        style={{ borderColor: 'var(--border-warm)', fontSize: '0.77rem' }}
                        onClick={() => sendQuestion(p)}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setShowSuggestions(false)}
                    aria-label="Hide suggestions"
                    style={{ padding: '0.2rem 0.45rem', fontSize: '0.78rem', color: 'var(--ink-muted)' }}
                  >
                    ✕
                  </button>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendQuestion(input);
                }}
                style={{ display: 'flex', gap: '0.6rem' }}
              >
                <input
                  className="paper-input"
                  placeholder="Ask your notes or request YouTube videos/playlists..."
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    if (showSuggestions) setShowSuggestions(false);
                  }}
                />
                <button type="submit" disabled={sending} className="btn btn-cobalt">
                  <Send size={15} />
                  {sending ? 'Sending...' : 'Send'}
                </button>
              </form>
            </div>
          </section>
        </>
      )}
    </AppLayout>
  );
}
