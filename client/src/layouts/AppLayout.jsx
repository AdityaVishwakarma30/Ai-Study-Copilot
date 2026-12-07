import { useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderOpen,
  BookOpenCheck,
  MessageSquareText,
  FileSpreadsheet,
  HelpCircle,
  Layers,
  CalendarClock,
  TrendingUp,
  Code2,
  ClipboardCheck,
  UserCircle,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Plus,
} from 'lucide-react';
import { StudyCopilotLogo } from '../components/Doodles';
import UploadModal from '../components/UploadModal';
import { useStudyUI } from '../context/StudyUIContext';
import './AppLayout.css';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/materials', label: 'My Materials', icon: FolderOpen },
  { to: '/study-room', label: 'Study Room', icon: BookOpenCheck },
  { to: '/chat', label: 'Ask Notes', icon: MessageSquareText },
  { to: '/summarizer', label: 'Summarizer', icon: FileSpreadsheet },
  { to: '/questions', label: 'Questions', icon: HelpCircle },
  { to: '/flashcards', label: 'Flashcards', icon: Layers },
  { to: '/code-explainer', label: 'Code Explainer', icon: Code2 },
  { to: '/quiz-generator', label: 'AI Quiz', icon: ClipboardCheck },
  { to: '/planner', label: 'Planner', icon: CalendarClock },
  { to: '/progress', label: 'Progress', icon: TrendingUp },
];

const MOBILE_TABS = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/materials', label: 'Notes', icon: FolderOpen },
  { to: '/study-room', label: 'Study', icon: BookOpenCheck },
  { to: '/chat', label: 'Ask AI', icon: MessageSquareText },
  { to: '/planner', label: 'Planner', icon: CalendarClock },
];

export default function AppLayout({ title = 'Dashboard', subtitle, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(() => {
    try {
      return localStorage.getItem('study_copilot_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const { user, setUploadModalOpen, toast } = useStudyUI();
  const location = useLocation();

  const handleToggleSidebar = () => {
    if (window.innerWidth <= 960) {
      setSidebarOpen((prev) => !prev);
    } else {
      setDesktopCollapsed((prev) => {
        const next = !prev;
        try {
          localStorage.setItem('study_copilot_sidebar_collapsed', String(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
    }
  };

  const toastBg =
    toast?.tone === 'sage'
      ? 'var(--sage-pastel)'
      : toast?.tone === 'peach'
      ? 'var(--peach-pastel)'
      : 'var(--blue-pastel)';

  return (
    <div className={`app-shell ${desktopCollapsed ? 'sidebar-collapsed' : ''}`}>
      {sidebarOpen && (
        <div
          className="mobile-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`app-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div>
          <div className="sidebar-brand">
            <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flex: 1 }}>
              <StudyCopilotLogo size={30} />
              <span style={{ fontWeight: 700, fontSize: '0.96rem' }}>Study Copilot</span>
            </Link>
            <button
              type="button"
              className="btn btn-ghost btn-sm mobile-menu-btn"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation"
            >
              <X size={16} />
            </button>
          </div>

          <nav className="sidebar-nav" aria-label="Main study navigation">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `sidebar-nav-link ${isActive ? 'active' : ''}`
                }
              >
                <Icon size={17} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <NavLink
            to="/profile"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `sidebar-nav-link ${isActive ? 'active' : ''}`
            }
          >
            <UserCircle size={17} />
            <span>Profile &amp; Settings</span>
          </NavLink>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm sidebar-toggle-btn"
              onClick={handleToggleSidebar}
              aria-label={desktopCollapsed ? 'Show sidebar' : 'Hide sidebar'}
              title={desktopCollapsed ? 'Show sidebar' : 'Hide sidebar'}
            >
              <span className="hide-on-mobile-icon">
                {desktopCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
              </span>
              <span className="show-on-mobile-icon">
                <Menu size={18} />
              </span>
            </button>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>{title}</h1>
              {subtitle && (
                <p className="text-muted" style={{ margin: 0, fontSize: '0.82rem' }}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setUploadModalOpen(true)}
            >
              <Plus size={15} />
              <span>Upload Notes</span>
            </button>
            <Link
              to="/profile"
              className="btn btn-ghost btn-sm"
              title={`${user.name} · Profile`}
            >
              <span
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: '50%',
                  background: 'var(--yellow-soft)',
                  border: '1.5px solid var(--border-ink)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                }}
              >
                {user.avatarInitials}
              </span>
              <span className="hide-on-xs">{user.name.split(' ')[0]}</span>
            </Link>
          </div>
        </header>

        <main className="app-content">{children}</main>
      </div>

      <nav className="mobile-bottom-nav" aria-label="Quick mobile navigation">
        {MOBILE_TABS.map(({ to, label, icon: Icon }) => {
          const isActive = location.pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className={`mobile-bottom-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <UploadModal />

      {toast && (
        <div className="toast-banner" style={{ background: toastBg }}>
          {toast.message}
        </div>
      )}
    </div>
  );
}
