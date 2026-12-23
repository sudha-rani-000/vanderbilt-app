import { useEffect, useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../App.jsx';
import { useLang, questions as Q } from '../i18n.jsx';
import Disclaimer from '../components/Banner.jsx';

export default function AssessmentDetail() {
  const { id } = useParams(); const { state } = useLocation(); const nav = useNavigate();
  const { user } = useAuth(); const { t, lang } = useLang();
  const [a, setA] = useState(null); const [err, setErr] = useState('');
  const [notes, setNotes] = useState(''); const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get(id).then((r) => { setA(r.assessment); setNotes(r.assessment.doctorNotes || ''); }).catch((e) => setErr(e.message));
  }, [id]);

  if (err) return <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-red-700">{err}</div>;
  if (!a) return <p className="text-slate-500">{t('loading')}</p>;

  const lbl = (scale, v) => { const o = (scale === 'symptom' ? Q.symptomScale : Q.performanceScale).find((x) => x.value === v); return lang === 'te' ? `${o.te} (${o.en})` : o.en; };
  const canReview = user.role === 'admin' || user.role === 'doctor';

  const pdf = async () => {
    try {
      const blob = await api.pdf(id); const url = URL.createObjectURL(blob);
      const l = document.createElement('a'); l.href = url; l.download = `${a.recordId}.pdf`; l.click(); URL.revokeObjectURL(url);
    } catch (e) { setErr(e.message); }
  };
  const save = async () => { try { const r = await api.review(id, notes); setA(r.assessment); setMsg(t('saved')); } catch (e) { setErr(e.message); } };
  const del = async () => { if (confirm(t('confirmDelete'))) { await api.remove(id).catch((e) => setErr(e.message)); nav('/'); } };

  return (
    <div className="space-y-4">
      {state?.created && <div role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{t('submittedOk')} <b>{state.created}</b></div>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-brand-700">{a.student.name} <span className="font-mono text-xs text-slate-400">{a.recordId}</span></h2>
        <div className="flex gap-2"><button className="btn-primary" onClick={pdf}>{t('downloadPdf')}</button>{user.role === 'admin' && <button className="btn-danger" onClick={del}>{t('delete')}</button>}</div>
      </div>
      <Disclaimer />
      <div className="card grid gap-2 text-sm sm:grid-cols-2">
        <div><b>{t('gradeLevel')}:</b> {a.student.gradeLevel}</div><div><b>{t('todaysDate')}:</b> {a.assessmentDate}</div>
        <div><b>{t('teacherName')}:</b> {a.teacher.name}</div><div><b>{t('classPeriod')}:</b> {a.teacher.classNamePeriod || '-'}</div>
        <div><b>{t('obsPeriod')}:</b> {a.observationPeriod.value} {t(a.observationPeriod.unit)}</div>
        <div><b>{lang === 'te' ? Q.medicationStatus.label.te : Q.medicationStatus.label.en}:</b> {(() => { const o = Q.medicationStatus.options.find((x) => x.value === a.medicationStatus); return lang === 'te' ? o.te : o.en; })()}</div>
      </div>

      <div className="card">
        <h3 className="mb-2 font-semibold text-brand-700">{t('officeUse')}</h3>
        <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          {Q.officeUseFields.map((f) => (<div key={f.key} className="flex justify-between gap-3 border-b border-slate-100 py-1"><dt>{lang === 'te' ? f.te : f.en}</dt><dd className="font-bold">{a.scores[f.key]}</dd></div>))}
        </dl>
      </div>

      {Q.sections.map((s) => (
        <div key={s.id} className="card">
          <h3 className="mb-2 font-semibold text-brand-700">{lang === 'te' ? s.title.te : s.title.en}</h3>
          <ul className="divide-y divide-slate-100 text-sm">
            {Q.items.filter((i) => i.n >= s.from && i.n <= s.to).map((i) => (
              <li key={i.n} className="flex flex-col justify-between gap-1 py-2 sm:flex-row sm:gap-4">
                <span>{i.n}. {lang === 'te' ? i.te : i.en}{lang === 'te' && <span className="block text-xs text-slate-400">{i.en}</span>}</span>
                <span className="shrink-0 font-semibold">{a.responses[i.n]} - {lbl(s.scale, a.responses[i.n])}</span>
              </li>))}
          </ul>
        </div>
      ))}

      {a.comments && <div className="card text-sm"><h3 className="mb-1 font-semibold">{t('comments')}</h3><p className="whitespace-pre-wrap">{a.comments}</p></div>}
      {canReview && (
        <div className="card space-y-2">
          <label className="label" htmlFor="dn">{t('clinicianNotes')}</label>
          <textarea id="dn" rows="4" maxLength={3000} className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="flex items-center gap-3"><button className="btn-primary" onClick={save}>{t('saveNotes')}</button>{msg && <span className="text-sm text-green-700">{msg}</span>}</div>
        </div>
      )}
    </div>
  );
}
