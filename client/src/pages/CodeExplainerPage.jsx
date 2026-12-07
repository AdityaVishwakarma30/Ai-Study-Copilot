import { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import {
  Code2,
  AlertTriangle,
  CheckCircle2,
  Terminal,
  RotateCw,
  ChevronDown,
  Search,
} from 'lucide-react';
import AppLayout from '../layouts/AppLayout';
import EmptyState from '../components/EmptyState';
import api, { getApiErrorMessage } from '../services/api';
import { useStudyUI } from '../context/StudyUIContext';
import './CodeExplainerPage.css';

const PROGRAMMING_LANGUAGES = [
  'Java', 'Python', 'C', 'C++', 'C#', 'JavaScript', 'TypeScript',
  'PHP', 'Kotlin', 'Swift', 'Go', 'Rust', 'Node.js', 'React / JSX',
];

const QUERY_DATA_LANGUAGES = [
  'SQL', 'MySQL', 'PostgreSQL', 'MongoDB Query', 'JSON',
  'XML', 'YAML', 'HTML', 'CSS', 'Bash / Shell',
];

const MONACO_LANG_MAP = {
  Java: 'java',
  Python: 'python',
  C: 'c',
  'C++': 'cpp',
  'C#': 'csharp',
  JavaScript: 'javascript',
  TypeScript: 'typescript',
  PHP: 'php',
  Kotlin: 'kotlin',
  Swift: 'swift',
  Go: 'go',
  Rust: 'rust',
  'Node.js': 'javascript',
  'React / JSX': 'javascript',
  SQL: 'sql',
  MySQL: 'sql',
  PostgreSQL: 'pgsql',
  'MongoDB Query': 'javascript',
  JSON: 'json',
  XML: 'xml',
  YAML: 'yaml',
  HTML: 'html',
  CSS: 'css',
  'Bash / Shell': 'shell',
};

const SAMPLE_SNIPPETS = {
  Java: `for (int i = 1; i <= 5; i++) {\n  System.out.println("Count: " + i);\n}`,
  SQL: `SELECT name, marks FROM students WHERE marks >= 80 ORDER BY marks DESC;`,
  JSON: `{\n  "course": "MCA",\n  "subjects": ["DBMS", "Java", "Data Mining"]\n}`,
};

export default function CodeExplainerPage() {
  const { user, showToast } = useStudyUI();
  const [code, setCode] = useState('');
  const [programmingLanguage, setProgrammingLanguage] = useState('Auto Detect Language');
  const [explanationLanguage, setExplanationLanguage] = useState(
    user.preferredLanguage === 'Hinglish' ? 'Hinglish' : 'English'
  );

  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [langSearch, setLangSearch] = useState('');

  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const [selectedLine, setSelectedLine] = useState(null);
  const [lineDetail, setLineDetail] = useState(null);
  const [loadingLine, setLoadingLine] = useState(false);

  const requestSeqRef = useRef(0);
  const abortRef = useRef(null);
  const lineAbortRef = useRef(null);
  const editorRef = useRef(null);

  const runLiveAnalysis = async (targetCode, targetProgLang, targetExpLang) => {
    const trimmed = targetCode.trim();
    if (!trimmed) {
      setResult(null);
      setError('');
      setAnalyzing(false);
      return;
    }

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const mySeq = ++requestSeqRef.current;
    setAnalyzing(true);
    setError('');

    try {
      const res = await api.post(
        '/ai/code-explain',
        {
          code: targetCode,
          programmingLanguage: targetProgLang,
          explanationLanguage: targetExpLang,
        },
        { signal: controller.signal, timeout: 60000 }
      );
      if (mySeq !== requestSeqRef.current) return;
      setResult(res.data.result);
      setSelectedLine(null);
      setLineDetail(null);
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
      if (mySeq !== requestSeqRef.current) return;
      setError(getApiErrorMessage(err, 'Could not analyze code.'));
    } finally {
      if (mySeq === requestSeqRef.current) {
        setAnalyzing(false);
      }
    }
  };

  // Automatic debounced live analysis (~950ms after typing stops)
  useEffect(() => {
    if (!code.trim()) {
      if (abortRef.current) abortRef.current.abort();
      return undefined;
    }

    const timer = setTimeout(() => {
      runLiveAnalysis(code, programmingLanguage, explanationLanguage);
    }, 950);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, programmingLanguage, explanationLanguage]);

  const handleCodeChange = (val) => {
    const next = val || '';
    setCode(next);
    if (!next.trim()) {
      setResult(null);
      setError('');
      setAnalyzing(false);
      setSelectedLine(null);
      setLineDetail(null);
    }
  };

  const setEditorCode = (next) => {
    if (editorRef.current && editorRef.current.getValue() !== next) {
      editorRef.current.setValue(next);
    }
    handleCodeChange(next);
  };

  const handleSelectLine = async (lineItem) => {
    setSelectedLine(lineItem);
    setLineDetail(null);
    setLoadingLine(true);

    if (lineAbortRef.current) lineAbortRef.current.abort();
    const controller = new AbortController();
    lineAbortRef.current = controller;

    try {
      const res = await api.post(
        '/ai/code-explain-line',
        {
          code,
          lineNumber: lineItem.lineNumber,
          lineText: lineItem.code,
          programmingLanguage: result?.detectedLanguage || programmingLanguage,
          explanationLanguage,
        },
        { signal: controller.signal, timeout: 60000 }
      );
      setLineDetail(res.data.detail);
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
      showToast(getApiErrorMessage(err, 'Could not load detailed line explanation.'), 'peach');
    } finally {
      setLoadingLine(false);
    }
  };

  const ql = langSearch.trim().toLowerCase();
  const filteredProg = PROGRAMMING_LANGUAGES.filter((l) => l.toLowerCase().includes(ql));
  const filteredData = QUERY_DATA_LANGUAGES.filter((l) => l.toLowerCase().includes(ql));

  const monacoLanguage =
    MONACO_LANG_MAP[
      programmingLanguage === 'Auto Detect Language'
        ? result?.detectedLanguage
        : programmingLanguage
    ] || 'plaintext';

  return (
    <AppLayout
      title="Live AI Code Explainer"
      subtitle="Type or paste any code, SQL query, or JSON — explanations update automatically"
    >
      {/* Controls Bar */}
      <section
        className="paper-card"
        style={{
          marginBottom: '1.2rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.65rem' }}>
          {/* Searchable Language Selector */}
          <div className="lang-picker-wrap">
            <button
              type="button"
              className="paper-select"
              onClick={() => setLangDropdownOpen((o) => !o)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              <span>{programmingLanguage}</span>
              <ChevronDown size={15} />
            </button>

            {langDropdownOpen && (
              <div className="lang-dropdown">
                <div style={{ position: 'relative', marginBottom: '0.3rem' }}>
                  <Search size={13} style={{ position: 'absolute', left: '0.55rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
                  <input
                    className="paper-input"
                    placeholder="Search language..."
                    value={langSearch}
                    onChange={(e) => setLangSearch(e.target.value)}
                    style={{ padding: '0.35rem 0.55rem 0.35rem 1.8rem', fontSize: '0.82rem' }}
                  />
                </div>

                {'auto detect language'.includes(ql) && (
                  <button
                    type="button"
                    className={`lang-option-btn ${programmingLanguage === 'Auto Detect Language' ? 'active' : ''}`}
                    onClick={() => {
                      setProgrammingLanguage('Auto Detect Language');
                      setLangDropdownOpen(false);
                    }}
                  >
                    Auto Detect Language (Default)
                  </button>
                )}

                {filteredProg.length > 0 && (
                  <>
                    <div className="lang-group-label">Programming Languages</div>
                    {filteredProg.map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        className={`lang-option-btn ${programmingLanguage === lang ? 'active' : ''}`}
                        onClick={() => {
                          setProgrammingLanguage(lang);
                          setLangDropdownOpen(false);
                        }}
                      >
                        {lang}
                      </button>
                    ))}
                  </>
                )}

                {filteredData.length > 0 && (
                  <>
                    <div className="lang-group-label">Query &amp; Data Languages</div>
                    {filteredData.map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        className={`lang-option-btn ${programmingLanguage === lang ? 'active' : ''}`}
                        onClick={() => {
                          setProgrammingLanguage(lang);
                          setLangDropdownOpen(false);
                        }}
                      >
                        {lang}
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="segmented-control">
            {['English', 'Hinglish'].map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setExplanationLanguage(lang)}
                className={`segmented-option ${explanationLanguage === lang ? 'active' : ''}`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={() => setEditorCode(SAMPLE_SNIPPETS.Java)}>
            Java Sample
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setEditorCode(SAMPLE_SNIPPETS.SQL)}>
            SQL Sample
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setEditorCode(SAMPLE_SNIPPETS.JSON)}>
            JSON Sample
          </button>
          {code && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditorCode('')}>
              Clear
            </button>
          )}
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
          }}
        >
          <span style={{ fontSize: '0.88rem', color: '#9a3e17' }}>{error}</span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => runLiveAnalysis(code, programmingLanguage, explanationLanguage)}
          >
            <RotateCw size={14} />
            Retry
          </button>
        </div>
      )}

      <div className="code-explainer-grid">
        {/* LEFT PANEL: MONACO CODE EDITOR */}
        <section className="ink-card code-editor-panel" style={{ display: 'grid', gap: '0.9rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '1rem' }}>
              <Code2 size={18} color="var(--blue-cobalt)" />
              Code Editor
            </strong>
            <span className="tag-pill tag-yellow">
              {result?.detectedLanguage && programmingLanguage === 'Auto Detect Language'
                ? `Detected: ${result.detectedLanguage}`
                : programmingLanguage}
            </span>
          </div>

          <div className="monaco-paper-wrap">
            <Editor
              height="290px"
              language={monacoLanguage}
              defaultValue=""
              onMount={(editor) => {
                editorRef.current = editor;
              }}
              onChange={handleCodeChange}
              theme="light"
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                fontFamily: "'JetBrains Mono', Consolas, 'Courier New', monospace",
                lineNumbers: 'on',
                scrollBeyondLastLine: false,
                // Keep each source line on one visual line; Monaco scrolls
                // horizontally instead of moving the next character below.
                wordWrap: 'off',
                wrappingIndent: 'none',
                scrollBeyondLastColumn: 4,
                scrollbar: { alwaysConsumeMouseWheel: true },
                padding: { top: 10, bottom: 10 },
                automaticLayout: true,
              }}
            />
          </div>

          {/* Expected Output & Syntax Check */}
          {result && (
            <div style={{ display: 'grid', gap: '0.8rem' }}>
              <div className="paper-card" style={{ background: 'var(--bg-paper)', padding: '0.9rem 1rem' }}>
                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.88rem', marginBottom: '0.35rem' }}>
                  <Terminal size={15} color="var(--blue-cobalt)" />
                  Expected Output / Result
                </strong>
                <div className="font-mono" style={{ fontSize: '0.84rem', whiteSpace: 'pre-wrap' }}>
                  {result.expectedOutput}
                </div>
              </div>

              {result.syntaxIssues?.length > 0 ? (
                <div className="paper-card" style={{ background: 'var(--peach-soft)', borderColor: '#e49c79', padding: '0.9rem 1rem' }}>
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.88rem', color: '#9a3e17', marginBottom: '0.4rem' }}>
                    <AlertTriangle size={15} />
                    Syntax / Validation Issues
                  </strong>
                  <ul style={{ margin: '0 0 0.65rem', paddingLeft: '1.15rem', fontSize: '0.86rem' }}>
                    {result.syntaxIssues.map((iss, idx) => (
                      <li key={idx}>
                        <strong>Line {iss.lineNumber}:</strong> {iss.issue}
                        {iss.suggestion ? ` — Fix: ${iss.suggestion}` : ''}
                      </li>
                    ))}
                  </ul>
                  {result.correctedCode && (
                    <pre
                      className="font-mono"
                      style={{
                        margin: 0,
                        padding: '0.6rem 0.75rem',
                        background: 'var(--bg-card-pure)',
                        borderRadius: 8,
                        border: '1px solid var(--border-warm)',
                        fontSize: '0.8rem',
                        overflowX: 'auto',
                      }}
                    >
                      {result.correctedCode}
                    </pre>
                  )}
                </div>
              ) : (
                <div className="paper-card" style={{ background: 'var(--sage-soft)', padding: '0.75rem 1rem', display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.86rem', color: '#147a40', fontWeight: 600 }}>
                  <CheckCircle2 size={16} />
                  Syntax looks valid.
                </div>
              )}
            </div>
          )}
        </section>

        {/* RIGHT PANEL: LIVE AI EXPLANATION */}
        <section className="paper-card code-explanation-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <strong style={{ fontSize: '1.05rem' }}>Live AI Explanation</strong>
            {analyzing && <span className="tag-pill tag-blue">Analyzing...</span>}
          </div>

          <div className="code-explanation-scroll">
          {!code.trim() ? (
            <EmptyState
              title="Start typing or pasting code"
              description="Write a full program, a single line, an SQL query, or a JSON object — explanations appear automatically."
            />
          ) : !result && analyzing ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
              <div className="font-hand" style={{ fontSize: '1.5rem' }}>
                Analyzing your code line by line...
              </div>
            </div>
          ) : result ? (
            <>
              <p className="text-secondary" style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.65 }}>
                {result.summary}
              </p>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <h3 className="font-hand" style={{ fontSize: '1.4rem', margin: 0 }}>
                    Line-by-Line Breakdown
                  </h3>
                  <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                    Click any line for detailed explanation
                  </span>
                </div>

                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  {result.lineByLine.map((item) => {
                    const isSelected = selectedLine?.lineNumber === item.lineNumber;
                    return (
                      <button
                        key={item.lineNumber}
                        type="button"
                        onClick={() => handleSelectLine(item)}
                        className={`code-line-item ${isSelected ? 'selected' : ''}`}
                      >
                        <span className="code-line-num">L{item.lineNumber}</span>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div className="font-mono" style={{ fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.18rem', wordBreak: 'break-word' }}>
                            {item.code}
                          </div>
                          <div className="text-secondary" style={{ fontSize: '0.86rem' }}>
                            {item.explanation}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedLine && (
                <div className="ink-card" style={{ background: 'var(--yellow-soft)', padding: '1rem 1.1rem' }}>
                  <strong style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.92rem' }}>
                    Detailed Explanation · Line {selectedLine.lineNumber}
                  </strong>
                  {loadingLine ? (
                    <span className="text-muted" style={{ fontSize: '0.86rem' }}>
                      Analyzing Line {selectedLine.lineNumber}...
                    </span>
                  ) : lineDetail ? (
                    <>
                      <p style={{ margin: '0 0 0.55rem', fontSize: '0.9rem', lineHeight: 1.6 }}>
                        {lineDetail.detailedExplanation}
                      </p>
                      {lineDetail.keyTerms?.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                          {lineDetail.keyTerms.map((term, i) => (
                            <span key={i} className="tag-pill tag-blue">
                              {term}
                            </span>
                          ))}
                        </div>
                      )}
                    </>
                  ) : null}
                </div>
              )}
            </>
          ) : null}
          </div>
        </section>
      </div>
    </AppLayout>
  );
}
