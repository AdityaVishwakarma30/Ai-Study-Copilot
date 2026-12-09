import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { TOKEN_KEY, getApiErrorMessage } from '../services/api';

const StudyUIContext = createContext(null);

const EMPTY_USER = {
  name: 'Student',
  email: '',
  program: 'MCA Student',
  college: '',
  dailyStudyHours: 3,
  preferredMode: 'Exam-ready',
  preferredLanguage: 'English',
  avatarInitials: 'ST',
};

export function StudyUIProvider({ children }) {
  const [user, setUser] = useState(EMPTY_USER);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  const [subjects, setSubjects] = useState([]);
  const [folders, setFolders] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [selectedMaterialId, setSelectedMaterialId] = useState(null);
  const [exams, setExams] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [topicProgress, setTopicProgress] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [flashcards, setFlashcards] = useState([]);

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadTargetContext, setUploadTargetContext] = useState({ subjectId: '', folderId: '' });
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = 'blue') => {
    setToast({ id: Date.now(), message, tone });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 2700 ? null : prev));
    }, 2800);
  }, []);

  const refreshFoldersAndMaterials = useCallback(async () => {
    const [folderRes, matRes] = await Promise.all([
      api.get('/folders'),
      api.get('/materials'),
    ]);
    setSubjects(folderRes.data?.subjects || []);
    setFolders(folderRes.data?.folders || []);
    const mats = matRes.data?.materials || [];
    setMaterials(mats);
    setSelectedMaterialId((prev) => prev || mats[0]?.id || null);
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    try {
      const [dashRes, progRes, folderRes, matRes, fcRes] = await Promise.all([
        api.get('/dashboard'),
        api.get('/progress'),
        api.get('/folders'),
        api.get('/materials'),
        api.get('/ai/flashcards'),
      ]);
      const dash = dashRes.data?.data || {};
      const loadedMaterials = matRes.data?.materials || dash.materials || [];
      setSubjects(folderRes.data?.subjects || dash.subjects || []);
      setFolders(folderRes.data?.folders || []);
      setMaterials(loadedMaterials);
      setSelectedMaterialId((prev) => prev || loadedMaterials[0]?.id || null);
      setExams(dash.exams || []);
      setTasks(dash.tasks || []);
      setTopicProgress(progRes.data?.topicProgress || dash.topicProgress || []);
      setSessions(progRes.data?.sessions || []);
      setFlashcards(fcRes.data?.flashcards || []);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not load study data'), 'peach');
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) {
        if (active) setAuthLoading(false);
        return;
      }
      try {
        const res = await api.get('/auth/me');
        if (!active) return;
        setUser(res.data.user);
        setIsAuthenticated(true);
        await loadWorkspaceData();
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        if (active) {
          setIsAuthenticated(false);
          setUser(EMPTY_USER);
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    }
    restoreSession();
    return () => {
      active = false;
    };
  }, [loadWorkspaceData]);

  const registerUser = async (payload) => {
    console.log('[FRONTEND] Registration started');

    try {
      const res = await api.post('/auth/register', payload);

      console.log('[FRONTEND] Registration response:', res.data);

      if (res.data.requiresVerification) {
        showToast(res.data.message || 'Verification OTP sent to your email', 'blue');
        return res.data;
      }

      localStorage.setItem(TOKEN_KEY, res.data.token);
      setUser(res.data.user);
      setIsAuthenticated(true);
      await loadWorkspaceData();
      showToast('Account created — welcome!', 'sage');
      return res.data.user;
    } catch (err) {
      console.error('[FRONTEND] Registration error:', err);
      throw err;
    }
  };

  const loginUser = async (payload) => {
    const res = await api.post('/auth/login', payload);
    localStorage.setItem(TOKEN_KEY, res.data.token);
    setUser(res.data.user);
    setIsAuthenticated(true);
    await loadWorkspaceData();
    showToast('Signed in!', 'sage');
    return res.data.user;
  };

  const logoutUser = () => {
    localStorage.removeItem(TOKEN_KEY);
    setIsAuthenticated(false);
    setUser(EMPTY_USER);
    setSubjects([]);
    setFolders([]);
    setMaterials([]);
    setSelectedMaterialId(null);
    setExams([]);
    setTasks([]);
    setTopicProgress([]);
    setSessions([]);
    setFlashcards([]);
    showToast('Logged out', 'blue');
  };

  const updateUserProfile = async (updates) => {
    try {
      const res = await api.patch('/auth/profile', updates);
      setUser(res.data.user);
      showToast('Settings saved', 'sage');
      return res.data.user;
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update profile'), 'peach');
      throw err;
    }
  };

  const addSubject = async (name, fullName, description = '', color = 'blue') => {
    if (!name.trim()) return null;
    try {
      const res = await api.post('/subjects', { name, fullName, description, color });
      await refreshFoldersAndMaterials();
      showToast(`Subject "${res.data.subject.name}" created`, 'sage');
      return res.data.subject;
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to add subject'), 'peach');
      return null;
    }
  };

  const updateSubject = async (id, updates) => {
    try {
      const res = await api.patch(`/subjects/${id}`, updates);
      await refreshFoldersAndMaterials();
      showToast('Subject updated', 'sage');
      return res.data.subject;
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update subject'), 'peach');
      return null;
    }
  };

  const deleteSubject = async (id) => {
    try {
      await api.delete(`/subjects/${id}`);
      await refreshFoldersAndMaterials();
      showToast('Subject folder deleted', 'peach');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete subject'), 'peach');
    }
  };

  const createFolder = async ({ subjectId, parentFolderId = null, name, description = '' }) => {
    try {
      const res = await api.post('/folders', { subjectId, parentFolderId, name, description });
      await refreshFoldersAndMaterials();
      showToast(`Folder "${res.data.folder.name}" created`, 'sage');
      return res.data.folder;
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to create folder'), 'peach');
      return null;
    }
  };

  const updateFolder = async (id, updates) => {
    try {
      await api.patch(`/folders/${id}`, updates);
      await refreshFoldersAndMaterials();
      showToast('Folder updated', 'sage');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update folder'), 'peach');
    }
  };

  const deleteFolder = async (id) => {
    try {
      await api.delete(`/folders/${id}`);
      await refreshFoldersAndMaterials();
      showToast('Folder deleted', 'peach');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete folder'), 'peach');
    }
  };

  const openUploadModal = (context = { subjectId: '', folderId: '' }) => {
    setUploadTargetContext({
      subjectId: context.subjectId || '',
      folderId: context.folderId || '',
    });
    setUploadModalOpen(true);
  };

  const uploadMaterials = async ({ files, title, subjectId, subject, folderId, module, chapterName }) => {
    const fileList = Array.isArray(files) ? files : [files];
    const formData = new FormData();
    for (const f of fileList) {
      formData.append('files', f);
    }
    if (title) formData.append('title', title);
    if (subjectId) formData.append('subjectId', subjectId);
    if (subject) formData.append('subject', subject);
    if (folderId) formData.append('folderId', folderId);
    if (module) formData.append('module', module);
    if (chapterName) formData.append('chapterName', chapterName);

    const res = await api.post('/materials/upload-multiple', formData, { timeout: 90000 });
    await refreshFoldersAndMaterials();

    const uploadedCount = res.data.materials?.length || 0;
    const dupCount = res.data.duplicates?.length || 0;
    if (uploadedCount > 0 && dupCount === 0) {
      showToast(`Uploaded ${uploadedCount} file(s) successfully`, 'sage');
    } else if (dupCount > 0) {
      showToast(`Uploaded ${uploadedCount} file(s); skipped ${dupCount} duplicate(s)`, 'yellow');
    }
    return res.data;
  };

  const updateMaterialItem = async (id, updates) => {
    try {
      const res = await api.patch(`/materials/${id}`, updates);
      await refreshFoldersAndMaterials();
      showToast('Material updated', 'sage');
      return res.data.material;
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update material'), 'peach');
      return null;
    }
  };

  const fetchMaterialDetails = async (id) => {
    const res = await api.get(`/materials/${id}`);
    return res.data;
  };

  const deleteMaterial = async (id) => {
    const target = materials.find((m) => (m._id || m.id) === id);
    try {
      await api.delete(`/materials/${id}`);
      await refreshFoldersAndMaterials();
      if (target) showToast(`Removed "${target.fileName}"`, 'peach');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete material'), 'peach');
    }
  };

  const bulkDeleteMaterials = async (materialIds) => {
    try {
      const res = await api.post('/materials/bulk-delete', { materialIds });
      await refreshFoldersAndMaterials();
      showToast(`Deleted ${res.data.deletedCount} file(s)`, 'peach');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete selected files'), 'peach');
    }
  };

  const addExam = async (subjectName, title, date) => {
    if (!title.trim() || !date) return;
    try {
      const res = await api.post('/exams', { subjectName, title, examDate: date });
      setExams((prev) =>
        [...prev, res.data.exam].sort((a, b) => new Date(a.examDate) - new Date(b.examDate))
      );
      showToast(`Exam "${res.data.exam.title}" added`, 'blue');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to add exam'), 'peach');
    }
  };

  const deleteExam = async (id) => {
    try {
      await api.delete(`/exams/${id}`);
      setExams((prev) => prev.filter((exam) => (exam._id || exam.id) !== id));
      showToast('Exam deleted', 'peach');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete exam'), 'peach');
    }
  };

  const toggleTask = async (id) => {
    const target = tasks.find((t) => (t._id || t.id) === id);
    if (!target) return;
    try {
      const res = await api.patch(`/planner/tasks/${id}`, { completed: !target.completed });
      setTasks((prev) => prev.map((t) => ((t._id || t.id) === id ? res.data.task : t)));
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update task'), 'peach');
    }
  };

  const deleteTask = async (id) => {
    try {
      await api.delete(`/planner/tasks/${id}`);
      setTasks((prev) => prev.filter((task) => (task._id || task.id) !== id));
      showToast('Revision task deleted', 'peach');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete task'), 'peach');
    }
  };

  const addTask = async (task) => {
    try {
      const res = await api.post('/planner/tasks', {
        day: task.day,
        subjectName: task.subject,
        title: task.title,
        difficulty: task.difficulty,
      });
      setTasks((prev) => [...prev, res.data.task]);
      showToast('Added revision task', 'sage');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not add task'), 'peach');
    }
  };

  const rescheduleIncompleteTasks = async () => {
    try {
      const res = await api.post('/planner/tasks/reschedule');
      setTasks(res.data.tasks || []);
      showToast('Rescheduled incomplete tasks', 'blue');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not reschedule tasks'), 'peach');
    }
  };

  const generateBalancedPlan = async (dailyStudyHours) => {
    try {
      const res = await api.post('/planner/generate', { dailyStudyHours });
      setTasks(res.data.tasks || []);
      setUser((prev) => ({ ...prev, dailyStudyHours }));
      showToast(`Generated realistic plan for ${dailyStudyHours} hrs/day`, 'sage');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not generate revision plan'), 'peach');
    }
  };

  const updateTopicDifficulty = async (topicName, status, subjectName = 'GENERAL') => {
    try {
      const res = await api.post('/progress/topics', { subjectName, topic: topicName, status });
      setTopicProgress((prev) => {
        const exists = prev.some((p) => p.topic === topicName);
        if (exists) {
          return prev.map((item) => (item.topic === topicName ? res.data.topicProgress : item));
        }
        return [res.data.topicProgress, ...prev];
      });
      showToast(`Updated "${topicName}" to ${status}`, 'blue');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update topic rating'), 'peach');
    }
  };

  const deleteTopicProgress = async (id) => {
    try {
      await api.delete(`/progress/topics/${id}`);
      setTopicProgress((prev) => prev.filter((item) => (item._id || item.id) !== id));
      showToast('Topic progress deleted', 'peach');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete topic progress'), 'peach');
    }
  };

  const deleteStudySession = async (id) => {
    try {
      await api.delete(`/progress/sessions/${id}`);
      setSessions((prev) => prev.filter((session) => (session._id || session.id) !== id));
      showToast('Study history entry deleted', 'peach');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete study history entry'), 'peach');
    }
  };

  const generateAiFlashcards = async (payload) => {
    const res = await api.post('/ai/flashcards/generate', payload, { timeout: 60000 });
    const created = res.data.flashcards || [];
    setFlashcards((prev) => [...created, ...prev]);
    showToast(`Generated ${created.length} flashcards`, 'sage');
    return created;
  };

  const updateFlashcardDifficulty = async (id, difficulty) => {
    try {
      const res = await api.patch(`/ai/flashcards/${id}`, { difficulty });
      setFlashcards((prev) =>
        prev.map((fc) => ((fc._id || fc.id) === id ? res.data.flashcard : fc))
      );
      showToast(`Marked flashcard as ${difficulty}`, difficulty === 'Easy' ? 'sage' : 'peach');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update flashcard'), 'peach');
    }
  };

  const toggleFlashcardSaved = async (id) => {
    const target = flashcards.find((fc) => (fc._id || fc.id) === id);
    if (!target) return;
    try {
      const res = await api.patch(`/ai/flashcards/${id}`, { saved: !target.saved });
      setFlashcards((prev) =>
        prev.map((fc) => ((fc._id || fc.id) === id ? res.data.flashcard : fc))
      );
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not save flashcard'), 'peach');
    }
  };

  const nextExam = [...exams].sort((a, b) => a.daysLeft - b.daysLeft)[0] || null;

  return (
    <StudyUIContext.Provider
      value={{
        user,
        setUser,
        isAuthenticated,
        authLoading,
        registerUser,
        loginUser,
        logoutUser,
        updateUserProfile,
        subjects,
        folders,
        addSubject,
        updateSubject,
        deleteSubject,
        createFolder,
        updateFolder,
        deleteFolder,
        materials,
        selectedMaterialId,
        setSelectedMaterialId,
        uploadMaterials,
        updateMaterialItem,
        fetchMaterialDetails,
        deleteMaterial,
        bulkDeleteMaterials,
        exams,
        addExam,
        deleteExam,
        nextExam,
        tasks,
        toggleTask,
        deleteTask,
        addTask,
        rescheduleIncompleteTasks,
        generateBalancedPlan,
        flashcards,
        setFlashcards,
        generateAiFlashcards,
        updateFlashcardDifficulty,
        toggleFlashcardSaved,
        topicProgress,
        updateTopicDifficulty,
        deleteTopicProgress,
        sessions,
        deleteStudySession,
        uploadModalOpen,
        setUploadModalOpen,
        uploadTargetContext,
        openUploadModal,
        toast,
        showToast,
      }}
    >
      {children}
    </StudyUIContext.Provider>
  );
}

export function useStudyUI() {
  const ctx = useContext(StudyUIContext);
  if (!ctx) throw new Error('useStudyUI must be used inside StudyUIProvider');
  return ctx;
}
