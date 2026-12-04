const { Material, DocumentChunk, Folder, Subject } = require('../../models');
const { collectDescendantFolderIds } = require('../../controllers/folderController');
const ApiError = require('../../utils/ApiError');

/**
 * Resolve single file, multiple files, unit folder (with subfolders), or full subject folder
 * into a flat array of user-owned Material documents.
 */
async function resolveSelectedMaterials({
  userId,
  selectionMode,
  materialId,
  materialIds,
  folderId,
  subjectId,
}) {
  const mode =
    selectionMode ||
    (Array.isArray(materialIds) && materialIds.length > 0
      ? 'multiple'
      : folderId || subjectId
      ? 'folder'
      : materialId
      ? 'single'
      : 'none');

  if (mode === 'none') {
    return { materials: [], readyMaterials: [], skippedFiles: [], label: 'General Syllabus' };
  }

  let found = [];
  let label = 'Selected Materials';

  if (mode === 'single') {
    if (!materialId) return { materials: [], readyMaterials: [], skippedFiles: [], label: 'None' };
    const mat = await Material.findOne({ _id: materialId, user: userId });
    if (!mat) throw new ApiError(404, 'Selected study material not found.');
    found = [mat];
    label = mat.originalFileName;
  } else if (mode === 'multiple') {
    const ids = Array.isArray(materialIds) ? materialIds.filter(Boolean) : [];
    if (!ids.length) throw new ApiError(400, 'Please select at least one file.');
    found = await Material.find({ _id: { $in: ids }, user: userId }).sort({ createdAt: 1 });
    if (!found.length) throw new ApiError(404, 'None of the selected files were found.');
    label = `${found.length} selected file(s)`;
  } else if (mode === 'folder') {
    if (folderId) {
      const folder = await Folder.findOne({ _id: folderId, user: userId });
      if (!folder) throw new ApiError(404, 'Selected folder not found.');
      const allSubjectFolders = await Folder.find({ user: userId, subject: folder.subject }).lean();
      const folderIds = collectDescendantFolderIds(allSubjectFolders, folder._id);
      found = await Material.find({ user: userId, folder: { $in: folderIds } }).sort({ createdAt: 1 });
      label = `Folder: ${folder.name}`;
    } else if (subjectId) {
      const subject = await Subject.findOne({ _id: subjectId, user: userId });
      if (!subject) throw new ApiError(404, 'Selected subject folder not found.');
      found = await Material.find({ user: userId, subject: subject._id }).sort({ createdAt: 1 });
      label = `Subject: ${subject.name}`;
    } else {
      throw new ApiError(400, 'Please select a subject or unit folder.');
    }
  }

  const readyMaterials = found.filter((m) => m.status === 'Ready');
  const skippedFiles = found
    .filter((m) => m.status !== 'Ready')
    .map((m) => `${m.originalFileName} (${m.status})`);

  return { materials: found, readyMaterials, skippedFiles, label };
}

/**
 * Build balanced combined context across 1..N Ready materials within `maxChars`.
 */
async function buildCombinedContext({ userId, readyMaterials = [], maxChars = 12000 }) {
  if (!readyMaterials.length) return '';

  const perDocCap = Math.max(900, Math.floor(maxChars / readyMaterials.length));
  const sections = [];
  let totalLen = 0;

  for (const mat of readyMaterials) {
    if (totalLen >= maxChars) break;
    const chunks = await DocumentChunk.find({ material: mat._id, user: userId })
      .sort({ chunkIndex: 1 })
      .select('content pageNumber sectionTitle')
      .lean();

    let docText = '';
    for (const ch of chunks) {
      const header = `[Doc: ${mat.originalFileName} | Subject: ${mat.subjectName} | Unit: ${mat.moduleUnit}${mat.chapterName ? ` | Chapter: ${mat.chapterName}` : ''} | Page: ${ch.pageNumber}]`;
      const piece = `${header}\n${ch.content}\n\n`;
      if (docText.length + piece.length > perDocCap && docText.length > 0) break;
      if (totalLen + docText.length + piece.length > maxChars && totalLen + docText.length > 0) break;
      docText += piece;
    }

    if (docText.trim()) {
      sections.push(docText.trim());
      totalLen += docText.length;
    }
  }

  return sections.join('\n\n---\n\n');
}

module.exports = { resolveSelectedMaterials, buildCombinedContext };
