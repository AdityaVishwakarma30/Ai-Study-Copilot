import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, LogOut } from 'lucide-react';
import AppLayout from '../layouts/AppLayout';
import { useStudyUI } from '../context/StudyUIContext';

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, updateUserProfile, logoutUser, subjects, addSubject } = useStudyUI();

  const [name, setName] = useState(user.name);
  const [college, setCollege] = useState(user.college);
  const [program, setProgram] = useState(user.program);
  const [preferredMode, setPreferredMode] = useState(user.preferredMode);
  const [preferredLanguage, setPreferredLanguage] = useState(user.preferredLanguage);
  const [newSub, setNewSub] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateUserProfile({
        name: name.trim() || user.name,
        college: college.trim(),
        program: program.trim() || user.program,
        preferredMode,
        preferredLanguage,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logoutUser();
    navigate('/login');
  };

  return (
    <AppLayout title="Profile & Settings" subtitle="Manage your account and study defaults">
      <div style={{ maxWidth: 680, display: 'grid', gap: '1.25rem' }}>
        <form onSubmit={handleSave} className="paper-card" style={{ display: 'grid', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                background: 'var(--yellow-soft)',
                border: '1.5px solid var(--border-ink)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
              }}
            >
              {user.avatarInitials}
            </div>
            <div>
              <strong style={{ fontSize: '1.1rem', display: 'block' }}>{user.name}</strong>
              <span className="text-muted" style={{ fontSize: '0.84rem' }}>{user.email}</span>
            </div>
          </div>

          <div>
            <label className="paper-label">Full Name</label>
            <input className="paper-input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
            <div>
              <label className="paper-label">Course / Semester</label>
              <input className="paper-input" value={program} onChange={(e) => setProgram(e.target.value)} />
            </div>
            <div>
              <label className="paper-label">College</label>
              <input className="paper-input" value={college} onChange={(e) => setCollege(e.target.value)} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
            <div>
              <label className="paper-label">Default Mode</label>
              <select className="paper-select" value={preferredMode} onChange={(e) => setPreferredMode(e.target.value)}>
                <option value="Beginner">Beginner</option>
                <option value="Exam-ready">Exam-ready</option>
                <option value="Deep dive">Deep dive</option>
              </select>
            </div>
            <div>
              <label className="paper-label">Language</label>
              <select className="paper-select" value={preferredLanguage} onChange={(e) => setPreferredLanguage(e.target.value)}>
                <option value="English">English</option>
                <option value="Hinglish">Hinglish</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.4rem' }}>
            <button type="button" className="btn btn-peach btn-sm" onClick={handleLogout}>
              <LogOut size={14} />
              Logout
            </button>
            <button type="submit" disabled={saving} className="btn btn-cobalt btn-sm">
              <Save size={14} />
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>

        <section className="paper-card" style={{ display: 'grid', gap: '0.75rem' }}>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>My Subjects</h3>
          {subjects.length === 0 ? (
            <p className="text-muted" style={{ margin: 0, fontSize: '0.86rem' }}>
              No subjects added yet.
            </p>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {subjects.map((s) => (
                <span key={s._id || s.id} className="tag-pill tag-blue">{s.name}</span>
              ))}
            </div>
          )}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newSub.trim()) return;
              await addSubject(newSub, newSub);
              setNewSub('');
            }}
            style={{ display: 'flex', gap: '0.5rem' }}
          >
            <input
              className="paper-input"
              placeholder="Add subject code (e.g., DBMS)"
              value={newSub}
              onChange={(e) => setNewSub(e.target.value)}
            />
            <button type="submit" className="btn btn-sm">Add</button>
          </form>
        </section>
      </div>
    </AppLayout>
  );
}
