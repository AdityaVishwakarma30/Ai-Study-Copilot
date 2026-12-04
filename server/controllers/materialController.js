const fs = require('fs/promises');
const path = require('path');
const { Material, DocumentChunk, Subject, Folder } = require('../models');
const { extractDocumentText } = require('../services/documents/extractText');
const { chunkDocumentPages } = require('../services/documents/chunkText');
const { embedMaterialChunks } = require('../services/rag/retrieval');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

function formatFileSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function detectFileType(fileName = '') {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === '.docx') return 'DOCX';
  if (ext === '.pptx') return 'PPTX';
  return 'PDF';
}

function formatMaterial(mat, chunkCount = null) {
  return {
    id: mat._id,
    _id: mat._id,
    title: mat.title,
    fileName: mat.originalFileName,
    fileType: mat.fileType,
    subjectId: mat.subject || null,
    subject: mat.subjectName,
    folderId: mat.folder || null,
    module: mat.moduleUnit,
    chapter: mat.chapterName || '',
    pages: mat.pageCount,
    size: formatFileSize(mat.fileSize),
    fileSize: mat.fileSize,
    extractedTextLength: mat.extractedTextLength,
    status: mat.status,
    errorMessage: mat.errorMessage,
    summarySnippet:
      mat.previewText ||
      (mat.status === 'Failed'
        ? mat.errorMessage
        : 'Extracted text ready for Study Room, Summarizer, and Notes Q&A.'),
    chunkCount,
    uploadedAt: new Date(mat.createdAt).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    }),
    createdAt: mat.createdAt,
  };
}

async function resolveSubjectAndFolder(userId, { subjectId, subjectNameInput, folderId }) {
  let linkedSubject = null;
  if (subjectId) {
    linkedSubject = await Subject.findOne({ _id: subjectId, user: userId });
    if (!linkedSubject) {
      throw new ApiError(404, 'Selected subject folder not found.');
    }
  } else if (subjectNameInput) {
    const cleanName = String(subjectNameInput).trim().toUpperCase();
    if (cleanName && cleanName !== 'GENERAL') {
      linkedSubject = await Subject.findOne({ user: userId, name: cleanName });
    }
  }

  let linkedFolder = null;
  if (folderId) {
    linkedFolder = await Folder.findOne({ _id: folderId, user: userId });
    if (!linkedFolder) {
      throw new ApiError(404, 'Selected folder not found.');
    }
    if (!linkedSubject) {
      linkedSubject = await Subject.findOne({ _id: linkedFolder.subject, user: userId });
    }
  }

  return {
    linkedSubject,
    linkedFolder,
    resolvedSubjectName: linkedSubject?.name || (subjectNameInput ? String(subjectNameInput).trim().toUpperCase() : 'GENERAL'),
  };
}

async function processSingleUploadedFile({
  userId,
  file,
  linkedSubject,
  linkedFolder,
  resolvedSubjectName,
  moduleUnit,
  chapterName,
  customTitle,
}) {
  const filePath = file.path;
  const originalName = file.originalname;

  // Duplicate file check inside same folder/subject
  const dupFilter = {
    user: userId,
    originalFileName: originalName,
    fileSize: file.size,
    folder: linkedFolder ? linkedFolder._id : null,
  };
  if (linkedSubject) dupFilter.subject = linkedSubject._id;

  const existingDup = await Material.findOne(dupFilter);
  if (existingDup) {
    await fs.unlink(filePath).catch(() => {});
    return {
      duplicate: true,
      fileName: originalName,
      message: `"${originalName}" already exists in this folder.`,
    };
  }

  const fileType = detectFileType(originalName);
  const title =
    (customTitle || '').trim() ||
    path
      .basename(originalName, path.extname(originalName))
      .replace(/[_-]+/g, ' ');

  const material = await Material.create({
    user: userId,
    subject: linkedSubject ? linkedSubject._id : null,
    folder: linkedFolder ? linkedFolder._id : null,
    subjectName: resolvedSubjectName,
    title,
    moduleUnit: (moduleUnit || linkedFolder?.name || 'General Notes').trim(),
    chapterName: (chapterName || '').trim(),
    originalFileName: originalName,
    storedFileName: file.filename,
    filePath,
    fileType,
    mimeType: file.mimetype || 'application/octet-stream',
    fileSize: file.size,
    status: 'Processing',
  });

  try {
    const extracted = await extractDocumentText(filePath, fileType);
    if (!extracted.fullText || extracted.fullText.trim().length === 0) {
      material.status = 'Failed';
      material.pageCount = extracted.pageCount || 0;
      material.errorMessage =
        'No selectable text was found in this file. Scanned PDFs (OCR) are planned for a future release.';
      await material.save();

      return {
        duplicate: false,
        material: formatMaterial(material, 0),
        warning: material.errorMessage,
      };
    }

    const chunks = chunkDocumentPages(extracted.pages);
    let chunkCount = 0;
    if (chunks.length > 0) {
      const inserted = await DocumentChunk.insertMany(
        chunks.map((chunk) => ({
          user: userId,
          material: material._id,
          ...chunk,
        }))
      );
      chunkCount = inserted.length;
      await embedMaterialChunks(inserted);
    }

    material.status = 'Ready';
    material.pageCount = extracted.pageCount || extracted.pages.length || 1;
    material.extractedTextLength = extracted.fullText.length;
    material.previewText =
      extracted.fullText.slice(0, 260).trim() +
      (extracted.fullText.length > 260 ? '...' : '');
    await material.save();

    return {
      duplicate: false,
      material: formatMaterial(material, chunkCount),
    };
  } catch (err) {
    material.status = 'Failed';
    material.errorMessage = `Failed to extract text: ${err.message}`;
    await material.save();

    return {
      duplicate: false,
      material: formatMaterial(material, 0),
      warning: material.errorMessage,
    };
  }
}

// POST /api/materials/upload (single file, backwards compatible)
const uploadMaterial = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please attach a PDF, DOCX, or PPTX file to upload.');
  }

  const { linkedSubject, linkedFolder, resolvedSubjectName } = await resolveSubjectAndFolder(
    req.user._id,
    {
      subjectId: req.body.subjectId,
      subjectNameInput: req.body.subject || req.body.subjectName,
      folderId: req.body.folderId,
    }
  );

  const outcome = await processSingleUploadedFile({
    userId: req.user._id,
    file: req.file,
    linkedSubject,
    linkedFolder,
    resolvedSubjectName,
    moduleUnit: req.body.module || req.body.moduleUnit,
    chapterName: req.body.chapterName,
    customTitle: req.body.title,
  });

  if (outcome.duplicate) {
    throw new ApiError(409, outcome.message);
  }

  return res.status(201).json({
    success: true,
    material: outcome.material,
    warning: outcome.warning,
  });
});

// POST /api/materials/upload-multiple
const uploadMultipleMaterials = asyncHandler(async (req, res) => {
  const files = req.files || [];
  if (!files.length) {
    throw new ApiError(400, 'Please attach at least one PDF, DOCX, or PPTX file.');
  }

  const { linkedSubject, linkedFolder, resolvedSubjectName } = await resolveSubjectAndFolder(
    req.user._id,
    {
      subjectId: req.body.subjectId,
      subjectNameInput: req.body.subject || req.body.subjectName,
      folderId: req.body.folderId,
    }
  );

  const uploaded = [];
  const duplicates = [];
  const warnings = [];

  for (const file of files) {
    const outcome = await processSingleUploadedFile({
      userId: req.user._id,
      file,
      linkedSubject,
      linkedFolder,
      resolvedSubjectName,
      moduleUnit: req.body.module || req.body.moduleUnit,
      chapterName: req.body.chapterName,
      customTitle: files.length === 1 ? req.body.title : '',
    });

    if (outcome.duplicate) {
      duplicates.push(outcome.fileName);
    } else {
      uploaded.push(outcome.material);
      if (outcome.warning) warnings.push(`${outcome.material.fileName}: ${outcome.warning}`);
    }
  }

  res.status(201).json({
    success: true,
    materials: uploaded,
    duplicates,
    warnings,
  });
});

// GET /api/materials
const getMaterials = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };

  if (req.query.subjectId) {
    filter.subject = req.query.subjectId;
  } else if (req.query.subject && req.query.subject !== 'All') {
    filter.subjectName = String(req.query.subject).trim().toUpperCase();
  }

  if (req.query.folderId) {
    filter.folder = req.query.folderId === 'root' ? null : req.query.folderId;
  }

  if (req.query.q && String(req.query.q).trim()) {
    const regex = new RegExp(
      String(req.query.q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i'
    );
    filter.$or = [
      { title: regex },
      { originalFileName: regex },
      { moduleUnit: regex },
      { chapterName: regex },
    ];
  }

  const materials = await Material.find(filter).sort({ createdAt: -1 });
  res.json({
    success: true,
    materials: materials.map((m) => formatMaterial(m)),
  });
});

// GET /api/materials/:id
const getMaterialById = asyncHandler(async (req, res) => {
  const material = await Material.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!material) {
    throw new ApiError(404, 'Material not found.');
  }

  const chunks = await DocumentChunk.find({
    material: material._id,
    user: req.user._id,
  })
    .sort({ chunkIndex: 1 })
    .limit(5)
    .select('chunkIndex pageNumber sectionTitle content');

  const totalChunks = await DocumentChunk.countDocuments({
    material: material._id,
    user: req.user._id,
  });

  res.json({
    success: true,
    material: formatMaterial(material, totalChunks),
    sampleChunks: chunks,
  });
});

// PATCH /api/materials/:id (rename or move between folders/subjects)
const updateMaterial = asyncHandler(async (req, res) => {
  const material = await Material.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!material) {
    throw new ApiError(404, 'Material not found.');
  }

  const { title, originalFileName, moduleUnit, chapterName, folderId, subjectId } = req.body;

  if (title !== undefined && String(title).trim()) {
    material.title = String(title).trim();
  }
  if (originalFileName !== undefined && String(originalFileName).trim()) {
    material.originalFileName = String(originalFileName).trim();
  }
  if (moduleUnit !== undefined) {
    material.moduleUnit = String(moduleUnit).trim();
  }
  if (chapterName !== undefined) {
    material.chapterName = String(chapterName).trim();
  }

  if (subjectId !== undefined) {
    if (subjectId === null || subjectId === '') {
      material.subject = null;
      material.subjectName = 'GENERAL';
    } else {
      const sub = await Subject.findOne({ _id: subjectId, user: req.user._id });
      if (!sub) throw new ApiError(404, 'Target subject not found.');
      material.subject = sub._id;
      material.subjectName = sub.name;
    }
  }

  if (folderId !== undefined) {
    if (folderId === null || folderId === '') {
      material.folder = null;
    } else {
      const folder = await Folder.findOne({ _id: folderId, user: req.user._id });
      if (!folder) throw new ApiError(404, 'Target folder not found.');
      material.folder = folder._id;
      material.moduleUnit = folder.name;
      const sub = await Subject.findOne({ _id: folder.subject, user: req.user._id });
      if (sub) {
        material.subject = sub._id;
        material.subjectName = sub.name;
      }
    }
  }

  await material.save();
  res.json({ success: true, material: formatMaterial(material) });
});

// DELETE /api/materials/:id
const deleteMaterial = asyncHandler(async (req, res) => {
  const material = await Material.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!material) {
    throw new ApiError(404, 'Material not found.');
  }

  await DocumentChunk.deleteMany({
    material: material._id,
    user: req.user._id,
  });

  await Material.deleteOne({ _id: material._id, user: req.user._id });

  if (material.filePath) {
    await fs.unlink(material.filePath).catch(() => {});
  }

  res.json({ success: true, message: 'Material deleted.' });
});

// POST /api/materials/bulk-delete
const bulkDeleteMaterials = asyncHandler(async (req, res) => {
  const ids = Array.isArray(req.body.materialIds) ? req.body.materialIds : [];
  if (!ids.length) {
    throw new ApiError(400, 'Select at least one file to delete.');
  }

  const materials = await Material.find({ _id: { $in: ids }, user: req.user._id });
  const ownedIds = materials.map((m) => m._id);

  if (ownedIds.length > 0) {
    await DocumentChunk.deleteMany({ user: req.user._id, material: { $in: ownedIds } });
    await Material.deleteMany({ user: req.user._id, _id: { $in: ownedIds } });
    for (const m of materials) {
      if (m.filePath) {
        await fs.unlink(m.filePath).catch(() => {});
      }
    }
  }

  res.json({ success: true, deletedCount: ownedIds.length });
});

module.exports = {
  uploadMaterial,
  uploadMultipleMaterials,
  getMaterials,
  getMaterialById,
  updateMaterial,
  deleteMaterial,
  bulkDeleteMaterials,
  formatMaterial,
};
