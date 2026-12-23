import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useLang } from '../i18n.jsx';

export default function Dashboard() {
  const { t } = useLang();
  const [q, setQ] = useState(''); const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null); const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setErr('');
    try { setData(await api.list({ q, from, to, page, limit: 10 })); } catch (e) { setErr(e.message); }
  }, [q, from, to, page]);

  useEffect(() => { const id = setTimeout(load, 250); return () => clearTimeout(id); }, [load]);
  useEffect(() => { setPage(1); }, [q, from, to]);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-brand-700">{t('dashboard')}</h2>
      <div className="card grid gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2"><label className="label" htmlFor="q">{t('search')}</label>
          <input id="q" className="input" value={q} maxLength={100} onChange={(e) => setQ(e.target.value)} /></div>
        <div><label className="label" htmlFor="from">{t('from')}</label><input id="from" type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="label" htmlFor="to">{t('to')}</label><input id="to" type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div>
      </div>
      {err && <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
      <div className="card overflow-x-auto p-0 sm:p-0">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-100 text-left text-xs uppercase text-slate-500">
            <tr><th className="px-4 py-2">{t('recordId')}</th><th className="px-4 py-2">{t('child')}</th><th className="hidden px-4 py-2 sm:table-cell">{t('grade')}</th><th className="px-4 py-2">{t('date')}</th><th /></tr>
          </thead>
          <tbody>
            {!data && <tr><td colSpan="5" className="px-4 py-6 text-center text-slate-500">{t('loading')}</td></tr>}
            {data?.items.length === 0 && <tr><td colSpan="5" className="px-4 py-6 text-center text-slate-500">{t('noRecords')}</td></tr>}
            {data?.items.map((a) => (
              <tr key={a.id} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="px-4 py-2 font-mono text-xs">{a.recordId}</td>
                <td className="px-4 py-2 font-medium">{a.student.name}</td>
                <td className="hidden px-4 py-2 sm:table-cell">{a.student.gradeLevel}</td>
                <td className="px-4 py-2">{a.assessmentDate}</td>
                <td className="px-4 py-2 text-right"><Link className="font-semibold text-brand-600 hover:underline" to={`/assessments/${a.id}`}>{t('view')}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && data.pages > 1 && (
        <div className="flex items-center justify-between">
          <button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('prev')}</button>
          <span className="text-sm text-slate-500">{data.page} / {data.pages}</span>
          <button className="btn-ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>{t('next')}</button>
        </div>
      )}
    </div>
  );
}
