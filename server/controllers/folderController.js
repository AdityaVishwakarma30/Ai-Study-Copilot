const fs = require('fs/promises');
const { Subject, Folder, Material, DocumentChunk } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

function collectDescendantFolderIds(allFolders, rootFolderId) {
  const ids = [String(rootFolderId)];
  const queue = [String(rootFolderId)];
  while (queue.length > 0) {
    const current = queue.shift();
    for (const f of allFolders) {
      if (f.parentFolder && String(f.parentFolder) === current) {
        const fid = String(f._id);
        ids.push(fid);
        queue.push(fid);
      }
    }
  }
  return ids;
}

// GET /api/folders
const getFolderTree = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const [subjects, folders, materials] = await Promise.all([
    Subject.find({ user: userId }).sort({ createdAt: 1 }).lean(),
    Folder.find({ user: userId }).sort({ name: 1 }).lean(),
    Material.find({ user: userId }).select('subject folder status').lean(),
  ]);

  const directCountByFolder = new Map();
  const countBySubject = new Map();
  for (const m of materials) {
    if (m.subject) {
      const sid = String(m.subject);
      countBySubject.set(sid, (countBySubject.get(sid) || 0) + 1);
    }
    if (m.folder) {
      const fid = String(m.folder);
      directCountByFolder.set(fid, (directCountByFolder.get(fid) || 0) + 1);
    }
  }

  // Compute total files inside each folder including subfolders
  const enrichedFolders = folders.map((f) => {
    const descendants = collectDescendantFolderIds(folders, f._id);
    const totalFiles = descendants.reduce(
      (sum, fid) => sum + (directCountByFolder.get(fid) || 0),
      0
    );
    return {
      ...f,
      directFileCount: directCountByFolder.get(String(f._id)) || 0,
      fileCount: totalFiles,
    };
  });

  const enrichedSubjects = subjects.map((s) => ({
    ...s,
    fileCount: countBySubject.get(String(s._id)) || 0,
    folderCount: folders.filter((f) => String(f.subject) === String(s._id)).length,
  }));

  res.json({
    success: true,
    subjects: enrichedSubjects,
    folders: enrichedFolders,
  });
});

// POST /api/folders
const createFolder = asyncHandler(async (req, res) => {
  const { subjectId, parentFolderId = null, name, description = '' } = req.body;

  if (!subjectId || !name || !String(name).trim()) {
    throw new ApiError(400, 'Subject and folder name are required.');
  }

  const subject = await Subject.findOne({ _id: subjectId, user: req.user._id });
  if (!subject) {
    throw new ApiError(404, 'Subject folder not found.');
  }

  let validParent = null;
  if (parentFolderId) {
    validParent = await Folder.findOne({
      _id: parentFolderId,
      user: req.user._id,
      subject: subject._id,
    });
    if (!validParent) {
      throw new ApiError(404, 'Parent folder not found in this subject.');
    }
  }

  const folder = await Folder.create({
    user: req.user._id,
    subject: subject._id,
    parentFolder: validParent ? validParent._id : null,
    name: String(name).trim(),
    description: String(description || '').trim(),
  });

  res.status(201).json({
    success: true,
    folder: { ...folder.toObject(), fileCount: 0, directFileCount: 0 },
  });
});

// PATCH /api/folders/:id
const updateFolder = asyncHandler(async (req, res) => {
  const folder = await Folder.findOne({ _id: req.params.id, user: req.user._id });
  if (!folder) {
    throw new ApiError(404, 'Folder not found.');
  }

  const { name, description } = req.body;
  if (name !== undefined && String(name).trim()) {
    folder.name = String(name).trim();
  }
  if (description !== undefined) {
    folder.description = String(description).trim();
  }

  await folder.save();
  res.json({ success: true, folder });
});

// DELETE /api/folders/:id
const deleteFolder = asyncHandler(async (req, res) => {
  const folder = await Folder.findOne({ _id: req.params.id, user: req.user._id });
  if (!folder) {
    throw new ApiError(404, 'Folder not found.');
  }

  const allUserFolders = await Folder.find({ user: req.user._id, subject: folder.subject }).lean();
  const folderIdsToDelete = collectDescendantFolderIds(allUserFolders, folder._id);

  // Delete materials inside this folder & subfolders cleanly
  const materials = await Material.find({
    user: req.user._id,
    folder: { $in: folderIdsToDelete },
  });

  const materialIds = materials.map((m) => m._id);
  if (materialIds.length > 0) {
    await DocumentChunk.deleteMany({ user: req.user._id, material: { $in: materialIds } });
    await Material.deleteMany({ user: req.user._id, _id: { $in: materialIds } });
    for (const m of materials) {
      if (m.filePath) {
        await fs.unlink(m.filePath).catch(() => {});
      }
    }
  }

  await Folder.deleteMany({ user: req.user._id, _id: { $in: folderIdsToDelete } });

  res.json({
    success: true,
    message: 'Folder and its contents deleted.',
    deletedFoldersCount: folderIdsToDelete.length,
    deletedFilesCount: materialIds.length,
  });
});

module.exports = {
  getFolderTree,
  createFolder,
  updateFolder,
  deleteFolder,
  collectDescendantFolderIds,
};
