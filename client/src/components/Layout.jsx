import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../App.jsx';
import { useLang } from '../i18n.jsx';
import LangToggle from './LangToggle.jsx';

export default function Layout() {
  const { user, setUser } = useAuth();
  const { t } = useLang();
  const nav = useNavigate();
  const link = ({ isActive }) => `rounded-md px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-white text-brand-700' : 'text-white/90 hover:bg-white/10'}`;
  const logout = async () => { await api.logout().catch(() => {}); setUser(null); nav('/login'); };

  return (
    <div className="min-h-screen">
      <header className="bg-brand-700 text-white shadow">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <div className="text-lg font-bold leading-tight">{t('hospital')}</div>
            <div className="text-xs text-white/80">{t('appName')}</div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <LangToggle />
            <span className="hidden text-sm text-white/80 sm:inline">{user.name} ({user.role})</span>
            <button onClick={logout} className="rounded-md border border-white/40 px-3 py-1 text-sm hover:bg-white/10">{t('signOut')}</button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl flex-wrap gap-2 px-4 pb-3" aria-label="Main">
          <NavLink to="/" end className={link}>{t('dashboard')}</NavLink>
          <NavLink to="/new" className={link}>{t('newAssessment')}</NavLink>
          {user.role === 'admin' && <NavLink to="/users" className={link}>{t('users')}</NavLink>}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-3 py-5 sm:px-4"><Outlet /></main>
    </div>
  );
}
