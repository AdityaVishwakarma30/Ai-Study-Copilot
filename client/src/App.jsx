import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { StudyUIProvider, useStudyUI } from './context/StudyUIContext';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DashboardPage from './pages/DashboardPage';
import MaterialsPage from './pages/MaterialsPage';
import StudyRoomPage from './pages/StudyRoomPage';
import ChatNotesPage from './pages/ChatNotesPage';
import SummarizerPage from './pages/SummarizerPage';
import QuestionsPage from './pages/QuestionsPage';
import FlashcardsPage from './pages/FlashcardsPage';
import PlannerPage from './pages/PlannerPage';
import ProgressPage from './pages/ProgressPage';
import ProfilePage from './pages/ProfilePage';
import CodeExplainerPage from './pages/CodeExplainerPage';
import QuizGeneratorPage from './pages/QuizGeneratorPage';

function ProtectedRoute({ children }) {
  const { isAuthenticated, authLoading } = useStudyUI();
  const location = useLocation();

  if (authLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg-paper)',
          color: 'var(--ink-muted)',
          fontWeight: 600,
        }}
      >
        Loading your study space...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}

export default function App() {
  return (
    <StudyUIProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/materials" element={<ProtectedRoute><MaterialsPage /></ProtectedRoute>} />
          <Route path="/study-room" element={<ProtectedRoute><StudyRoomPage /></ProtectedRoute>} />
          <Route path="/chat" element={<ProtectedRoute><ChatNotesPage /></ProtectedRoute>} />
          <Route path="/summarizer" element={<ProtectedRoute><SummarizerPage /></ProtectedRoute>} />
          <Route path="/questions" element={<ProtectedRoute><QuestionsPage /></ProtectedRoute>} />
          <Route path="/flashcards" element={<ProtectedRoute><FlashcardsPage /></ProtectedRoute>} />
          <Route path="/planner" element={<ProtectedRoute><PlannerPage /></ProtectedRoute>} />
          <Route path="/progress" element={<ProtectedRoute><ProgressPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/code-explainer" element={<ProtectedRoute><CodeExplainerPage /></ProtectedRoute>} />
          <Route path="/quiz-generator" element={<ProtectedRoute><QuizGeneratorPage /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </StudyUIProvider>
  );
}
