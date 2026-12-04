import { Check, Folder, FileText, Layers } from 'lucide-react';
import { useStudyUI } from '../context/StudyUIContext';
import './MaterialSelector.css';

export function buildSelectionPayload(sel) {
  if (!sel || sel.selectionMode === 'none') return {};
  if (sel.selectionMode === 'single') {
    return sel.materialId ? { selectionMode: 'single', materialId: sel.materialId } : {};
  }
  if (sel.selectionMode === 'multiple') {
    return { selectionMode: 'multiple', materialIds: sel.materialIds || [] };
  }
  if (sel.selectionMode === 'folder') {
    return {
      selectionMode: 'folder',
      subjectId: sel.subjectId || undefined,
      folderId: sel.folderId || undefined,
    };
  }
  return {};
}

export default function MaterialSelector({ value, onChange, allowNone = false }) {
  const { subjects, folders, materials } = useStudyUI();

  const mode = value?.selectionMode || (allowNone ? 'none' : 'single');
  const materialId = value?.materialId || materials[0]?._id || materials[0]?.id || '';
  const materialIds = value?.materialIds || [];
  const subjectId = value?.subjectId || subjects[0]?._id || '';
  const folderId = value?.folderId || '';

  const subjectFolders = folders.filter((f) => String(f.subject) === String(subjectId));

  const setMode = (nextMode) => {
    onChange({
      selectionMode: nextMode,
      materialId: nextMode === 'single' ? materialId : '',
      materialIds: nextMode === 'multiple' ? materialIds : [],
      subjectId: nextMode === 'folder' ? subjectId : '',
      folderId: nextMode === 'folder' ? folderId : '',
    });
  };

  const toggleMulti = (id) => {
    const next = materialIds.includes(id)
      ? materialIds.filter((x) => x !== id)
      : [...materialIds, id];
    onChange({ ...value, selectionMode: 'multiple', materialIds: next });
  };

  // Compute readable summary of what will be analyzed
  let summaryText = 'No study material selected';
  if (mode === 'none') {
    summaryText = 'General syllabus mode (no file restriction)';
  } else if (mode === 'single') {
    const mat = materials.find((m) => (m._id || m.id) === materialId);
    summaryText = mat ? `Analyzing 1 file: ${mat.fileName}` : 'Select a file';
  } else if (mode === 'multiple') {
    summaryText = `${materialIds.length} file(s) selected for combined analysis`;
  } else if (mode === 'folder') {
    const sub = subjects.find((s) => String(s._id) === String(subjectId));
    const fol = folders.find((f) => String(f._id) === String(folderId));
    if (fol) {
      summaryText = `Analyzing folder "${fol.name}" (${fol.fileCount ?? 0} files incl. subfolders)`;
    } else if (sub) {
      summaryText = `Analyzing entire subject "${sub.name}" (${sub.fileCount ?? 0} files)`;
    }
  }

  return (
    <div className="mat-selector">
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
        <span className="paper-label" style={{ margin: 0 }}>
          Study Material Scope
        </span>
        <div className="segmented-control">
          {allowNone && (
            <button
              type="button"
              onClick={() => setMode('none')}
              className={`segmented-option ${mode === 'none' ? 'active' : ''}`}
            >
              No File
            </button>
          )}
          <button
            type="button"
            onClick={() => setMode('single')}
            className={`segmented-option ${mode === 'single' ? 'active' : ''}`}
          >
            Single File
          </button>
          <button
            type="button"
            onClick={() => setMode('folder')}
            className={`segmented-option ${mode === 'folder' ? 'active' : ''}`}
          >
            Complete Folder
          </button>
          <button
            type="button"
            onClick={() => setMode('multiple')}
            className={`segmented-option ${mode === 'multiple' ? 'active' : ''}`}
          >
            Multiple Files
          </button>
        </div>
      </div>

      {mode === 'single' && (
        <select
          className="paper-select"
          value={materialId}
          onChange={(e) => onChange({ ...value, selectionMode: 'single', materialId: e.target.value })}
        >
          {materials.length === 0 && <option value="">No uploaded files</option>}
          {materials.map((m) => (
            <option key={m._id || m.id} value={m._id || m.id}>
              {m.fileName} — {m.subject} ({m.module})
            </option>
          ))}
        </select>
      )}

      {mode === 'folder' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
          <select
            className="paper-select"
            value={subjectId}
            onChange={(e) =>
              onChange({ ...value, selectionMode: 'folder', subjectId: e.target.value, folderId: '' })
            }
          >
            {subjects.length === 0 && <option value="">No subject folders</option>}
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} — {s.fullName} ({s.fileCount ?? 0} files)
              </option>
            ))}
          </select>

          <select
            className="paper-select"
            value={folderId}
            onChange={(e) => onChange({ ...value, selectionMode: 'folder', subjectId, folderId: e.target.value })}
            disabled={!subjectId}
          >
            <option value="">Entire Subject Folder</option>
            {subjectFolders.map((f) => (
              <option key={f._id} value={f._id}>
                {f.name} ({f.fileCount ?? 0} files)
              </option>
            ))}
          </select>
        </div>
      )}

      {mode === 'multiple' && (
        <div className="mat-selector-multi">
          {materials.length === 0 ? (
            <span className="text-muted" style={{ fontSize: '0.84rem', padding: '0.35rem' }}>
              No uploaded files available.
            </span>
          ) : (
            materials.map((m) => {
              const id = m._id || m.id;
              const checked = materialIds.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  className="mat-selector-row"
                  onClick={() => toggleMulti(id)}
                >
                  <span className={`check-box ${checked ? 'checked' : ''}`} style={{ width: 18, height: 18 }}>
                    {checked && <Check size={11} strokeWidth={3} />}
                  </span>
                  <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {m.fileName}
                  </span>
                  <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                    {m.subject}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}

      <div className="mat-selector-summary">
        {mode === 'folder' ? <Folder size={13} /> : mode === 'multiple' ? <Layers size={13} /> : <FileText size={13} />}
        <span>{summaryText}</span>
      </div>
    </div>
  );
}
