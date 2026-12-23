import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useLang } from '../i18n.jsx';

export default function Users() {
  const { t } = useLang();
  const [list, setList] = useState([]); const [err, setErr] = useState('');
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'doctor' });
  const load = () => api.users().then((r) => setList(r.users)).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault(); setErr('');
    try { await api.createUser(f); setF({ name: '', email: '', password: '', role: 'doctor' }); load(); }
    catch (x) { setErr([x.message, ...(x.details || []).map((d) => `${d.path}: ${d.message}`)].join(' | ')); }
  };
  const toggle = async (u) => { try { await api.setActive(u._id, !u.active); load(); } catch (x) { setErr(x.message); } };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-brand-700">{t('users')}</h2>
      {err && <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
      <form onSubmit={add} className="card grid gap-3 sm:grid-cols-5">
        <input className="input" placeholder={t('name')} aria-label={t('name')} required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className="input" type="email" placeholder={t('email')} aria-label={t('email')} required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <input className="input" type="password" placeholder={t('password')} aria-label={t('password')} autoComplete="new-password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <select className="input" aria-label={t('role')} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option>admin</option><option>doctor</option><option>staff</option></select>
        <button className="btn-primary">{t('addUser')}</button>
        <p className="text-xs text-slate-500 sm:col-span-5">{t('pwHint')}</p>
      </form>
      <div className="card overflow-x-auto p-0 sm:p-0">
        <table className="min-w-full text-sm"><tbody>
          {list.map((u) => (<tr key={u._id} className="border-t border-slate-100 first:border-0">
            <td className="px-4 py-2 font-medium">{u.name}</td><td className="px-4 py-2">{u.email}</td><td className="px-4 py-2">{u.role}</td>
            <td className="px-4 py-2 text-right"><button className="btn-ghost" onClick={() => toggle(u)}>{u.active ? t('deactivate') : t('activate')}</button></td>
          </tr>))}
        </tbody></table>
      </div>
    </div>
  );
}
