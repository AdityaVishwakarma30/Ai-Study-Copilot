import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  UploadCloud,
  FolderPlus,
  Folder,
  FolderOpen,
  Trash2,
  Eye,
  Edit3,
  FolderInput,
  ChevronRight,
  X,
  Check,
} from 'lucide-react';
import AppLayout from '../layouts/AppLayout';
import EmptyState from '../components/EmptyState';
import { useStudyUI } from '../context/StudyUIContext';

export default function MaterialsPage() {
  const {
    subjects,
    folders,
    materials,
    addSubject,
    updateSubject,
    deleteSubject,
    createFolder,
    updateFolder,
    deleteFolder,
    updateMaterialItem,
    deleteMaterial,
    bulkDeleteMaterials,
    fetchMaterialDetails,
    selectedMaterialId,
    setSelectedMaterialId,
    openUploadModal,
  } = useStudyUI();

  const [currentSubjectId, setCurrentSubjectId] = useState(null);
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [query, setQuery] = useState('');

  // Multi-file selection
  const [selectedIds, setSelectedIds] = useState([]);

  // Inline create modals/forms
  const [subjectModal, setSubjectModal] = useState(null); // { mode: 'create'|'edit', item? }
  const [subCode, setSubCode] = useState('');
  const [subFullName, setSubFullName] = useState('');
  const [subDesc, setSubDesc] = useState('');

  const [folderModal, setFolderModal] = useState(null); // { mode: 'create'|'edit', item? }
  const [folderName, setFolderName] = useState('');
  const [folderDesc, setFolderDesc] = useState('');

  const [renameMat, setRenameMat] = useState(null);
  const [renameTitle, setRenameTitle] = useState('');
  const [renameFileName, setRenameFileName] = useState('');

  const [moveMat, setMoveMat] = useState(null);
  const [moveSubjectId, setMoveSubjectId] = useState('');
  const [moveFolderId, setMoveFolderId] = useState('');

  const [detailData, setDetailData] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const activeSubject = subjects.find((s) => String(s._id) === String(currentSubjectId)) || null;
  const activeFolder = folders.find((f) => String(f._id) === String(currentFolderId)) || null;

  // Build folder breadcrumb chain inside activeSubject
  const folderBreadcrumbs = [];
  let cursor = activeFolder;
  while (cursor) {
    folderBreadcrumbs.unshift(cursor);
    cursor = cursor.parentFolder
      ? folders.find((f) => String(f._id) === String(cursor.parentFolder))
      : null;
  }

  const q = query.trim().toLowerCase();

  const filteredSubjects = subjects.filter(
    (s) =>
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.fullName.toLowerCase().includes(q) ||
      (s.description || '').toLowerCase().includes(q)
  );

  // Child folders at current level
  const childFolders = currentSubjectId
    ? folders.filter(
        (f) =>
          String(f.subject) === String(currentSubjectId) &&
          String(f.parentFolder || '') === String(currentFolderId || '') &&
          (!q || f.name.toLowerCase().includes(q))
      )
    : [];

  // Files at current level (or search across all when searching at root)
  const visibleMaterials = materials.filter((m) => {
    const matchesSearch =
      !q ||
      m.title.toLowerCase().includes(q) ||
      m.fileName.toLowerCase().includes(q) ||
      m.module.toLowerCase().includes(q);
    if (!matchesSearch) return false;

    if (!currentSubjectId) {
      return q ? true : !m.subjectId;
    }
    if (String(m.subjectId || '') !== String(currentSubjectId)) return false;
    return String(m.folderId || '') === String(currentFolderId || '');
  });

  const badgeClass = (type) => {
    if (type === 'DOCX') return 'file-badge file-badge-docx';
    if (type === 'PPTX') return 'file-badge file-badge-pptx';
    return 'file-badge file-badge-pdf';
  };

  const toggleSelectId = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleOpenDetails = async (mat) => {
    const id = mat._id || mat.id;
    setSelectedMaterialId(id);
    setDetailData({ material: mat, sampleChunks: [] });
    setLoadingDetails(true);
    try {
      const full = await fetchMaterialDetails(id);
      setDetailData(full);
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleSaveSubjectModal = async (e) => {
    e.preventDefault();
    if (!subCode.trim()) return;
    if (subjectModal.mode === 'create') {
      await addSubject(subCode, subFullName || subCode, subDesc);
    } else {
      await updateSubject(subjectModal.item._id, {
        name: subCode,
        fullName: subFullName || subCode,
        description: subDesc,
      });
    }
    setSubjectModal(null);
  };

  const handleSaveFolderModal = async (e) => {
    e.preventDefault();
    if (!folderName.trim()) return;
    if (folderModal.mode === 'create') {
      await createFolder({
        subjectId: currentSubjectId,
        parentFolderId: currentFolderId,
        name: folderName,
        description: folderDesc,
      });
    } else {
      await updateFolder(folderModal.item._id, {
        name: folderName,
        description: folderDesc,
      });
    }
    setFolderModal(null);
  };

  return (
    <AppLayout
      title="My Materials"
      subtitle="Organize subjects, unit folders, and study documents"
    >
      {/* Top Action & Breadcrumb Bar */}
      <div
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
        {/* Breadcrumb Navigation */}
        <nav aria-label="Folder breadcrumbs" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', fontSize: '0.9rem' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ fontWeight: !currentSubjectId ? 700 : 500, padding: '0.25rem 0.5rem' }}
            onClick={() => {
              setCurrentSubjectId(null);
              setCurrentFolderId(null);
              setSelectedIds([]);
            }}
          >
            All Subjects
          </button>

          {activeSubject && (
            <>
              <ChevronRight size={15} className="text-muted" />
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ fontWeight: !currentFolderId ? 700 : 500, padding: '0.25rem 0.5rem' }}
                onClick={() => {
                  setCurrentFolderId(null);
                  setSelectedIds([]);
                }}
              >
                {activeSubject.name}
              </button>
            </>
          )}

          {folderBreadcrumbs.map((f, idx) => (
            <span key={f._id} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <ChevronRight size={15} className="text-muted" />
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{
                  fontWeight: idx === folderBreadcrumbs.length - 1 ? 700 : 500,
                  padding: '0.25rem 0.5rem',
                }}
                onClick={() => {
                  setCurrentFolderId(f._id);
                  setSelectedIds([]);
                }}
              >
                {f.name}
              </button>
            </span>
          ))}
        </nav>

        {/* Actions */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {!currentSubjectId ? (
            <button
              type="button"
              className="btn btn-yellow btn-sm"
              onClick={() => {
                setSubCode('');
                setSubFullName('');
                setSubDesc('');
                setSubjectModal({ mode: 'create' });
              }}
            >
              <FolderPlus size={15} />
              New Subject Folder
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-yellow btn-sm"
              onClick={() => {
                setFolderName('');
                setFolderDesc('');
                setFolderModal({ mode: 'create' });
              }}
            >
              <FolderPlus size={15} />
              New Subfolder
            </button>
          )}

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() =>
              openUploadModal({
                subjectId: currentSubjectId || '',
                folderId: currentFolderId || '',
              })
            }
          >
            <UploadCloud size={15} />
            Upload Files Here
          </button>
        </div>
      </div>

      {/* Search & Bulk Actions */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          marginBottom: '1.25rem',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 360 }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: '0.8rem',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--ink-muted)',
            }}
          />
          <input
            className="paper-input"
            placeholder="Search subjects, folders, or files..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ paddingLeft: '2.25rem' }}
          />
        </div>

        {selectedIds.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="tag-pill tag-blue">{selectedIds.length} selected</span>
            <button
              type="button"
              className="btn btn-peach btn-sm"
              onClick={async () => {
                if (window.confirm(`Delete ${selectedIds.length} selected file(s)?`)) {
                  await bulkDeleteMaterials(selectedIds);
                  setSelectedIds([]);
                }
              }}
            >
              <Trash2 size={14} />
              Delete Selected
            </button>
          </div>
        )}
      </div>

      {/* ROOT VIEW: SUBJECT FOLDERS */}
      {!currentSubjectId && (
        <section style={{ marginBottom: '1.5rem' }}>
          <h2 className="font-hand" style={{ fontSize: '1.45rem', margin: '0 0 0.65rem' }}>
            Subject Folders
          </h2>
          {filteredSubjects.length === 0 ? (
            <EmptyState
              title="No subject folders yet"
              description="Create a subject folder (e.g., Data Mining, Java, DBMS) to organize units and study files."
              actionLabel="Create Subject Folder"
              onAction={() => {
                setSubCode('');
                setSubFullName('');
                setSubDesc('');
                setSubjectModal({ mode: 'create' });
              }}
            />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' }}>
              {filteredSubjects.map((sub) => (
                <article
                  key={sub._id}
                  className="ink-card"
                  style={{
                    background: 'var(--bg-card-pure)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '0.8rem',
                  }}
                >
                  <div
                    onClick={() => {
                      setCurrentSubjectId(sub._id);
                      setCurrentFolderId(null);
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.45rem' }}>
                      <FolderOpen size={24} color="var(--blue-cobalt)" />
                      <span className="tag-pill tag-yellow">
                        {sub.fileCount ?? 0} files
                      </span>
                    </div>
                    <h3 style={{ margin: '0 0 0.2rem', fontSize: '1.08rem', fontWeight: 800 }}>
                      {sub.name} — {sub.fullName}
                    </h3>
                    {sub.description && (
                      <p className="text-secondary" style={{ margin: 0, fontSize: '0.84rem' }}>
                        {sub.description}
                      </p>
                    )}
                  </div>

                  <div style={{ borderTop: '1px solid var(--border-warm)', paddingTop: '0.6rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setCurrentSubjectId(sub._id);
                        setCurrentFolderId(null);
                      }}
                    >
                      Open
                    </button>
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        title="Rename subject"
                        onClick={() => {
                          setSubCode(sub.name);
                          setSubFullName(sub.fullName);
                          setSubDesc(sub.description || '');
                          setSubjectModal({ mode: 'edit', item: sub });
                        }}
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        title="Delete subject"
                        style={{ color: '#b71c1c' }}
                        onClick={() => {
                          if (window.confirm(`Delete subject "${sub.name}"?`)) {
                            deleteSubject(sub._id);
                          }
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* SUBFOLDERS (UNITS / CHAPTERS) */}
      {currentSubjectId && childFolders.length > 0 && (
        <section style={{ marginBottom: '1.4rem' }}>
          <h2 className="font-hand" style={{ fontSize: '1.4rem', margin: '0 0 0.6rem' }}>
            Folders
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '0.9rem' }}>
            {childFolders.map((folder) => (
              <article
                key={folder._id}
                className="paper-card"
                style={{
                  borderColor: 'var(--border-ink)',
                  background: 'var(--bg-paper)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '0.7rem',
                }}
              >
                <div
                  onClick={() => {
                    setCurrentFolderId(folder._id);
                    setSelectedIds([]);
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                    <Folder size={22} color="#d97706" />
                    <span className="tag-pill tag-sage">{folder.fileCount ?? 0} files</span>
                  </div>
                  <strong style={{ display: 'block', fontSize: '0.98rem' }}>{folder.name}</strong>
                  {folder.description && (
                    <span className="text-muted" style={{ fontSize: '0.8rem' }}>{folder.description}</span>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-warm)', paddingTop: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setCurrentFolderId(folder._id);
                      setSelectedIds([]);
                    }}
                  >
                    Open Folder
                  </button>
                  <div style={{ display: 'flex', gap: '0.2rem' }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setFolderName(folder.name);
                        setFolderDesc(folder.description || '');
                        setFolderModal({ mode: 'edit', item: folder });
                      }}
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ color: '#b71c1c' }}
                      onClick={() => {
                        if (window.confirm(`Delete folder "${folder.name}" and all files inside it?`)) {
                          deleteFolder(folder._id);
                        }
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* FILES AT CURRENT LOCATION */}
      {(currentSubjectId || visibleMaterials.length > 0) && (
        <section>
          <h2 className="font-hand" style={{ fontSize: '1.4rem', margin: '0 0 0.6rem' }}>
            {currentSubjectId ? 'Files in this folder' : q ? 'Matching Files' : 'Uncategorized Files'}
          </h2>
          {visibleMaterials.length === 0 ? (
            <EmptyState
              title="No files in this folder yet"
              description="Upload PDFs, DOCX, or PPTX files here, or create a subfolder for a unit/chapter."
              actionLabel="Upload Files Here"
              onAction={() =>
                openUploadModal({
                  subjectId: currentSubjectId || '',
                  folderId: currentFolderId || '',
                })
              }
            />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '1rem' }}>
              {visibleMaterials.map((mat) => {
                const matId = mat._id || mat.id;
                const isSelected = matId === selectedMaterialId;
                const isChecked = selectedIds.includes(matId);
                return (
                  <article
                    key={matId}
                    className="paper-card"
                    style={{
                      borderColor: isChecked || isSelected ? 'var(--border-ink)' : 'var(--border-warm)',
                      background: isChecked ? 'var(--yellow-soft)' : isSelected ? 'var(--blue-soft)' : 'var(--bg-card-pure)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '0.85rem',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.6rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                          <button
                            type="button"
                            onClick={() => toggleSelectId(matId)}
                            className={`check-box ${isChecked ? 'checked' : ''}`}
                            aria-label={`Select ${mat.fileName}`}
                          >
                            {isChecked && <Check size={12} strokeWidth={3} />}
                          </button>
                          <span className={badgeClass(mat.fileType)}>{mat.fileType}</span>
                          <span className="font-mono text-muted" style={{ fontSize: '0.76rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {mat.fileName}
                          </span>
                        </div>
                        <span className={`tag-pill ${mat.status === 'Failed' ? 'tag-peach' : 'tag-sage'}`}>
                          {mat.status}
                        </span>
                      </div>

                      <h3 style={{ margin: '0 0 0.25rem', fontSize: '0.98rem', fontWeight: 700 }}>
                        {mat.title}
                      </h3>
                      <div className="text-muted" style={{ fontSize: '0.79rem' }}>
                        {mat.subject} · {mat.module} · {mat.pages || 0} pages · {mat.size}
                      </div>
                    </div>

                    <div style={{ borderTop: '1px solid var(--border-warm)', paddingTop: '0.6rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.35rem', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <Link
                          to="/study-room"
                          onClick={() => setSelectedMaterialId(matId)}
                          className="btn btn-primary btn-sm"
                        >
                          Study
                        </Link>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleOpenDetails(mat)}
                        >
                          <Eye size={14} />
                          Details
                        </button>
                      </div>

                      <div style={{ display: 'flex', gap: '0.2rem' }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          title="Rename file"
                          onClick={() => {
                            setRenameMat(mat);
                            setRenameTitle(mat.title);
                            setRenameFileName(mat.fileName);
                          }}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          title="Move to folder"
                          onClick={() => {
                            setMoveMat(mat);
                            setMoveSubjectId(mat.subjectId || subjects[0]?._id || '');
                            setMoveFolderId(mat.folderId || '');
                          }}
                        >
                          <FolderInput size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          title="Delete file"
                          style={{ color: '#b71c1c' }}
                          onClick={() => {
                            if (window.confirm(`Delete "${mat.fileName}"?`)) {
                              deleteMaterial(matId);
                            }
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Subject Create/Edit Modal */}
      {subjectModal && (
        <div className="modal-backdrop" onClick={() => setSubjectModal(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', borderBottom: '1.5px solid var(--border-warm)' }}>
              <strong>{subjectModal.mode === 'create' ? 'New Subject Folder' : 'Rename Subject Folder'}</strong>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSubjectModal(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveSubjectModal} style={{ padding: '1.25rem', display: 'grid', gap: '0.85rem' }}>
              <div>
                <label className="paper-label">Subject Short Code</label>
                <input className="paper-input" placeholder="e.g., DM or JAVA" value={subCode} onChange={(e) => setSubCode(e.target.value)} required />
              </div>
              <div>
                <label className="paper-label">Subject Full Name</label>
                <input className="paper-input" placeholder="e.g., Data Mining" value={subFullName} onChange={(e) => setSubFullName(e.target.value)} />
              </div>
              <div>
                <label className="paper-label">Description (optional)</label>
                <input className="paper-input" placeholder="e.g., Clustering, Association Rules, Classification" value={subDesc} onChange={(e) => setSubDesc(e.target.value)} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setSubjectModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-cobalt">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Subfolder Create/Edit Modal */}
      {folderModal && (
        <div className="modal-backdrop" onClick={() => setFolderModal(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', borderBottom: '1.5px solid var(--border-warm)' }}>
              <strong>{folderModal.mode === 'create' ? 'New Unit / Chapter Folder' : 'Rename Folder'}</strong>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFolderModal(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveFolderModal} style={{ padding: '1.25rem', display: 'grid', gap: '0.85rem' }}>
              <div>
                <label className="paper-label">Folder Name</label>
                <input className="paper-input" placeholder="e.g., Unit 1 – Introduction" value={folderName} onChange={(e) => setFolderName(e.target.value)} required />
              </div>
              <div>
                <label className="paper-label">Description (optional)</label>
                <input className="paper-input" placeholder="Topics covered in this unit..." value={folderDesc} onChange={(e) => setFolderDesc(e.target.value)} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setFolderModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-cobalt">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rename File Modal */}
      {renameMat && (
        <div className="modal-backdrop" onClick={() => setRenameMat(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', borderBottom: '1.5px solid var(--border-warm)' }}>
              <strong>Rename Study Material</strong>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRenameMat(null)}><X size={16} /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await updateMaterialItem(renameMat._id || renameMat.id, {
                  title: renameTitle,
                  originalFileName: renameFileName,
                });
                setRenameMat(null);
              }}
              style={{ padding: '1.25rem', display: 'grid', gap: '0.85rem' }}
            >
              <div>
                <label className="paper-label">Document Title</label>
                <input className="paper-input" value={renameTitle} onChange={(e) => setRenameTitle(e.target.value)} required />
              </div>
              <div>
                <label className="paper-label">File Name</label>
                <input className="paper-input" value={renameFileName} onChange={(e) => setRenameFileName(e.target.value)} required />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setRenameMat(null)}>Cancel</button>
                <button type="submit" className="btn btn-cobalt">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Move File Modal */}
      {moveMat && (
        <div className="modal-backdrop" onClick={() => setMoveMat(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', borderBottom: '1.5px solid var(--border-warm)' }}>
              <strong>Move &ldquo;{moveMat.fileName}&rdquo;</strong>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMoveMat(null)}><X size={16} /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await updateMaterialItem(moveMat._id || moveMat.id, {
                  subjectId: moveSubjectId || null,
                  folderId: moveFolderId || null,
                });
                setMoveMat(null);
              }}
              style={{ padding: '1.25rem', display: 'grid', gap: '0.85rem' }}
            >
              <div>
                <label className="paper-label">Target Subject</label>
                <select
                  className="paper-select"
                  value={moveSubjectId}
                  onChange={(e) => {
                    setMoveSubjectId(e.target.value);
                    setMoveFolderId('');
                  }}
                >
                  <option value="">General (No Subject)</option>
                  {subjects.map((s) => (
                    <option key={s._id} value={s._id}>{s.name} — {s.fullName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="paper-label">Target Folder</label>
                <select
                  className="paper-select"
                  value={moveFolderId}
                  onChange={(e) => setMoveFolderId(e.target.value)}
                  disabled={!moveSubjectId}
                >
                  <option value="">Subject Root</option>
                  {folders
                    .filter((f) => String(f.subject) === String(moveSubjectId))
                    .map((f) => (
                      <option key={f._id} value={f._id}>{f.name}</option>
                    ))}
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setMoveMat(null)}>Cancel</button>
                <button type="submit" className="btn btn-cobalt">Move File</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {detailData?.material && (
        <div className="modal-backdrop" onClick={() => setDetailData(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 1.25rem', borderBottom: '1.5px solid var(--border-warm)' }}>
              <strong>{detailData.material.fileName}</strong>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDetailData(null)}><X size={16} /></button>
            </div>
            <div style={{ padding: '1.25rem', display: 'grid', gap: '0.85rem' }}>
              <h3 style={{ margin: 0 }}>{detailData.material.title}</h3>
              <div className="text-muted" style={{ fontSize: '0.82rem' }}>
                Subject: {detailData.material.subject} · {detailData.material.module} · {detailData.material.size} ·{' '}
                {detailData.material.pages || 0} pages · Status: <strong>{detailData.material.status}</strong>
                {typeof detailData.material.chunkCount === 'number' && ` · ${detailData.material.chunkCount} chunks`}
              </div>
              {detailData.material.status === 'Failed' ? (
                <div className="paper-card" style={{ background: 'var(--peach-soft)', fontSize: '0.88rem' }}>
                  {detailData.material.errorMessage || 'Text extraction failed for this file.'}
                </div>
              ) : (
                <div className="paper-card" style={{ background: 'var(--bg-card-pure)', fontSize: '0.86rem', maxHeight: 220, overflowY: 'auto' }}>
                  <div className="text-muted" style={{ fontSize: '0.76rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                    EXTRACTED TEXT PREVIEW
                  </div>
                  {loadingDetails ? (
                    <span className="text-muted">Loading extracted text...</span>
                  ) : detailData.sampleChunks?.length > 0 ? (
                    detailData.sampleChunks.map((ch) => (
                      <p key={ch.chunkIndex} style={{ margin: '0 0 0.6rem', whiteSpace: 'pre-line' }}>
                        <strong>[{ch.sectionTitle}]</strong> {ch.content}
                      </p>
                    ))
                  ) : (
                    <p style={{ margin: 0 }}>{detailData.material.summarySnippet}</p>
                  )}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <Link to="/summarizer" className="btn btn-yellow btn-sm" onClick={() => setDetailData(null)}>Summarize</Link>
                <Link to="/chat" className="btn btn-primary btn-sm" onClick={() => setDetailData(null)}>Ask AI</Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
