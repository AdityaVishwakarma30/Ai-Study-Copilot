import { useState, useRef, useEffect } from 'react';
import { UploadCloud, X, FileText, CheckCircle2 } from 'lucide-react';
import { useStudyUI } from '../context/StudyUIContext';
import { getApiErrorMessage } from '../services/api';

export default function UploadModal() {
  const {
    uploadModalOpen,
    setUploadModalOpen,
    uploadTargetContext,
    subjects,
    folders,
    uploadMaterials,
    showToast,
  } = useStudyUI();

  const [dragActive, setDragActive] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [folderId, setFolderId] = useState('');
  const [moduleName, setModuleName] = useState('');
  const [chapterName, setChapterName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (uploadModalOpen) {
      setSubjectId(uploadTargetContext?.subjectId || subjects[0]?._id || '');
      setFolderId(uploadTargetContext?.folderId || '');
    }
  }, [uploadModalOpen, uploadTargetContext, subjects]);

  if (!uploadModalOpen) return null;

  const subjectFolders = folders.filter((f) => String(f.subject) === String(subjectId));

  const handleFilesPick = (fileList) => {
    if (!fileList || fileList.length === 0) return;
    const valid = [];
    for (const file of Array.from(fileList)) {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (!['pdf', 'docx', 'pptx'].includes(ext)) {
        const msg = `Unsupported format "${file.name}". Allowed: .pdf, .docx, .pptx`;
        setError(msg);
        showToast(msg, 'peach');
        return;
      }
      valid.push(file);
    }
    setError('');
    setSelectedFiles(valid);
    if (valid.length === 1 && !title) {
      setTitle(valid[0].name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    handleFilesPick(e.dataTransfer.files);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFiles.length) {
      setError('Please select at least one PDF, DOCX, or PPTX file.');
      return;
    }

    setUploading(true);
    setError('');
    try {
      const chosenSubject = subjects.find((s) => String(s._id) === String(subjectId));
      await uploadMaterials({
        files: selectedFiles,
        title: selectedFiles.length === 1 ? title.trim() : '',
        subjectId: subjectId || undefined,
        subject: chosenSubject?.name || 'GENERAL',
        folderId: folderId || undefined,
        module: moduleName.trim() || undefined,
        chapterName: chapterName.trim() || undefined,
      });
      setSelectedFiles([]);
      setTitle('');
      setModuleName('');
      setChapterName('');
      setUploadModalOpen(false);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Upload failed. Please try again.'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => !uploading && setUploadModalOpen(false)}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1rem 1.25rem',
            borderBottom: '1.5px solid var(--border-warm)',
            background: 'var(--bg-paper-alt)',
          }}
        >
          <div>
            <span className="font-hand" style={{ fontSize: '1.55rem', fontWeight: 700 }}>
              + Upload Study Materials
            </span>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.8rem' }}>
              Upload single or multiple PDF, DOCX, and PPTX files (max 15 MB each)
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => !uploading && setUploadModalOpen(false)}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '1.25rem', display: 'grid', gap: '0.9rem' }}>
          {error && (
            <div
              style={{
                background: 'var(--coral-soft)',
                border: '1.5px solid #ef9a9a',
                borderRadius: 'var(--radius-sm)',
                padding: '0.55rem 0.85rem',
                fontSize: '0.84rem',
                color: '#b71c1c',
              }}
            >
              {error}
            </div>
          )}

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            style={{
              border: `2px dashed ${dragActive ? 'var(--border-ink)' : 'var(--border-dashed)'}`,
              background: dragActive ? 'var(--blue-soft)' : 'var(--bg-card-pure)',
              borderRadius: 'var(--radius-md)',
              padding: '1.35rem 1rem',
              textAlign: 'center',
              cursor: 'pointer',
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.docx,.pptx"
              hidden
              onChange={(e) => handleFilesPick(e.target.files)}
            />
            {selectedFiles.length > 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                <CheckCircle2 size={20} color="var(--green-check)" />
                <span style={{ fontWeight: 600 }}>
                  {selectedFiles.length === 1
                    ? selectedFiles[0].name
                    : `${selectedFiles.length} files selected`}
                </span>
              </div>
            ) : (
              <>
                <UploadCloud size={28} style={{ margin: '0 auto 0.4rem', color: 'var(--ink-secondary)' }} />
                <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                  Drop PDF, DOCX, or PPTX files here, or <span className="marker-yellow">browse</span>
                </div>
                <div className="text-muted" style={{ fontSize: '0.78rem', marginTop: '0.2rem' }}>
                  Select one or multiple files at once
                </div>
              </>
            )}
          </div>

          {selectedFiles.length <= 1 && (
            <div>
              <label className="paper-label">Document Title (optional)</label>
              <input
                className="paper-input"
                placeholder="Auto-filled from filename if left blank"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
            <div>
              <label className="paper-label">Subject Folder</label>
              <select
                className="paper-select"
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setFolderId('');
                }}
              >
                <option value="">General (No Subject)</option>
                {subjects.map((sub) => (
                  <option key={sub._id} value={sub._id}>
                    {sub.name} — {sub.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="paper-label">Unit / Chapter Folder</label>
              <select
                className="paper-select"
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                disabled={!subjectId}
              >
                <option value="">Subject Root</option>
                {subjectFolders.map((f) => (
                  <option key={f._id} value={f._id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
            <div>
              <label className="paper-label">Unit Label (optional)</label>
              <input
                className="paper-input"
                placeholder="e.g., Unit 1 · Intro"
                value={moduleName}
                onChange={(e) => setModuleName(e.target.value)}
              />
            </div>
            <div>
              <label className="paper-label">Chapter (optional)</label>
              <input
                className="paper-input"
                placeholder="e.g., Chapter 2"
                value={chapterName}
                onChange={(e) => setChapterName(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.2rem' }}>
            <button
              type="button"
              disabled={uploading}
              className="btn btn-ghost"
              onClick={() => setUploadModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" disabled={uploading} className="btn btn-primary">
              <FileText size={16} />
              {uploading ? 'Extracting & Saving...' : 'Upload & Process'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
