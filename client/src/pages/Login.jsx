import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../App.jsx';
import { useLang } from '../i18n.jsx';
import LangToggle from '../components/LangToggle.jsx';

export default function Login() {
  const { setUser } = useAuth();
  const { t } = useLang();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { setUser((await api.login(f.email, f.password)).user); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-brand-700 to-brand-800 p-4">
      <div className="mb-4"><LangToggle /></div>
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4" noValidate>
        <div className="text-center">
          <h1 className="text-2xl font-bold text-brand-700">{t('hospital')}</h1>
          <p className="text-sm text-slate-500">{t('appName')}</p>
          <p className="mt-1 text-xs text-slate-400">{t('staffOnly')}</p>
        </div>
        {err && <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
        <div><label className="label" htmlFor="email">{t('email')}</label>
          <input id="email" type="email" autoComplete="username" required className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div><label className="label" htmlFor="pw">{t('password')}</label>
          <input id="pw" type="password" autoComplete="current-password" required className="input" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
        <button className="btn-primary w-full" disabled={busy || !f.email || !f.password}>{t('signIn')}</button>
      </form>
    </div>
  );
}
