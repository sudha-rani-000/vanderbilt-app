import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useLang, questions as Q } from '../i18n.jsx';
import QuestionRow from '../components/QuestionRow.jsx';
import Disclaimer from '../components/Banner.jsx';

const today = () => new Date().toISOString().slice(0, 10);
const empty = {
  student: { name: '', gradeLevel: '', dateOfBirth: '', gender: '', schoolName: '' },
  teacher: { name: '', classNamePeriod: '', classTime: '', contact: '' },
  assessmentDate: today(), observationPeriod: { value: '', unit: 'months' }, medicationStatus: '', comments: '',
};

export default function NewAssessment() {
  const { t, lang } = useLang();
  const nav = useNavigate();
  const [form, setForm] = useState(empty);
  const [resp, setResp] = useState({});
  const [step, setStep] = useState(0); // 0 info, 1..4 sections, 5 review
  const [errs, setErrs] = useState({});
  const [showMissing, setShowMissing] = useState(false);
  const [apiErr, setApiErr] = useState(''); const [busy, setBusy] = useState(false);
  const total = Q.sections.length + 2;

  const set = (grp, k, v) => setForm((f) => ({ ...f, [grp]: { ...f[grp], [k]: v } }));

  const validateInfo = () => {
    const e = {};
    if (!form.student.name.trim()) e.studentName = true;
    if (!form.student.gradeLevel.trim()) e.gradeLevel = true;
    if (!form.teacher.name.trim()) e.teacherName = true;
    if (!form.assessmentDate || form.assessmentDate > today()) e.assessmentDate = true;
    if (form.student.dateOfBirth && form.student.dateOfBirth > today()) e.dob = true;
    const v = Number(form.observationPeriod.value);
    if (!Number.isInteger(v) || v < 1 || v > 999) e.obs = true;
    if (!form.medicationStatus) e.med = true;
    setErrs(e); return Object.keys(e).length === 0;
  };

  const sectionItems = (s) => Q.items.filter((i) => i.n >= s.from && i.n <= s.to);
  const missingIn = (s) => sectionItems(s).filter((i) => resp[i.n] === undefined);

  const next = () => {
    if (step === 0) { if (!validateInfo()) return; }
    else if (step <= Q.sections.length) { if (missingIn(Q.sections[step - 1]).length) { setShowMissing(true); return; } }
    setShowMissing(false); setStep(step + 1); window.scrollTo({ top: 0 });
  };
  const prev = () => { setShowMissing(false); setStep(step - 1); window.scrollTo({ top: 0 }); };

  const submit = async () => {
    setApiErr(''); setBusy(true);
    try {
      const body = {
        ...form,
        student: { ...form.student, dateOfBirth: form.student.dateOfBirth || '' },
        observationPeriod: { value: Number(form.observationPeriod.value), unit: form.observationPeriod.unit },
        responses: Object.fromEntries(Object.entries(resp).map(([k, v]) => [k, Number(v)])),
        language: lang,
      };
      const r = await api.create(body);
      nav(`/assessments/${r.assessment.id}`, { state: { created: r.assessment.recordId } });
    } catch (e) {
      setApiErr([e.message, ...(e.details || []).map((d) => `${d.path}: ${d.message}`)].join('\n'));
    } finally { setBusy(false); }
  };

  const err = (k) => (errs[k] ? <p className="mt-1 text-xs text-red-600">{t('required')}</p> : null);
  const cls = (k) => `input ${errs[k] ? 'border-red-500' : ''}`;
  const progress = useMemo(() => Math.round(((step) / (total - 1)) * 100), [step, total]);
  const sec = step >= 1 && step <= Q.sections.length ? Q.sections[step - 1] : null;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-brand-700">{t('formName')}</h2>
        <p className="text-xs text-slate-500">{t('translationNote')}</p>
      </div>
      <div aria-label="progress" className="h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} /></div>
      <p className="text-sm text-slate-600">{t('step')} {step + 1} {t('of')} {total}: <b>{step === 0 ? t('stepInfo') : sec ? (lang === 'te' ? sec.title.te : sec.title.en) : t('stepReview')}</b></p>

      {step === 0 && (
        <div className="card space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="sn">{t('childName')} *</label><input id="sn" maxLength={100} className={cls('studentName')} value={form.student.name} onChange={(e) => set('student', 'name', e.target.value)} />{err('studentName')}</div>
            <div><label className="label" htmlFor="gl">{t('gradeLevel')} *</label><input id="gl" maxLength={30} className={cls('gradeLevel')} value={form.student.gradeLevel} onChange={(e) => set('student', 'gradeLevel', e.target.value)} />{err('gradeLevel')}</div>
            <div><label className="label" htmlFor="dob">{t('dob')}</label><input id="dob" type="date" max={today()} className={cls('dob')} value={form.student.dateOfBirth} onChange={(e) => set('student', 'dateOfBirth', e.target.value)} />{err('dob')}</div>
            <div><label className="label" htmlFor="gen">{t('gender')}</label>
              <select id="gen" className="input" value={form.student.gender} onChange={(e) => set('student', 'gender', e.target.value)}>
                <option value="" /><option value="male">{t('male')}</option><option value="female">{t('female')}</option><option value="other">{t('other')}</option>
              </select></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="sch">{t('school')}</label><input id="sch" maxLength={150} className="input" value={form.student.schoolName} onChange={(e) => set('student', 'schoolName', e.target.value)} /></div>
          </div>
          <hr />
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="tn">{t('teacherName')} *</label><input id="tn" maxLength={100} className={cls('teacherName')} value={form.teacher.name} onChange={(e) => set('teacher', 'name', e.target.value)} />{err('teacherName')}</div>
            <div><label className="label" htmlFor="td">{t('todaysDate')} *</label><input id="td" type="date" max={today()} className={cls('assessmentDate')} value={form.assessmentDate} onChange={(e) => setForm({ ...form, assessmentDate: e.target.value })} />{err('assessmentDate')}</div>
            <div><label className="label" htmlFor="cp">{t('classPeriod')}</label><input id="cp" maxLength={100} className="input" value={form.teacher.classNamePeriod} onChange={(e) => set('teacher', 'classNamePeriod', e.target.value)} /></div>
            <div><label className="label" htmlFor="ct">{t('classTime')}</label><input id="ct" maxLength={50} className="input" value={form.teacher.classTime} onChange={(e) => set('teacher', 'classTime', e.target.value)} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="tc">{t('contact')}</label><input id="tc" maxLength={100} className="input" value={form.teacher.contact} onChange={(e) => set('teacher', 'contact', e.target.value)} /></div>
          </div>
          <hr />
          <p className="text-sm text-slate-700">{lang === 'te' ? Q.directions.te : Q.directions.en}</p>
          {lang === 'te' && <p className="text-xs text-slate-500">{Q.directions.en}</p>}
          <div className="flex flex-wrap items-end gap-3">
            <div><label className="label" htmlFor="ov">{t('obsPeriod')} *</label>
              <input id="ov" type="number" min="1" max="999" className={`${cls('obs')} w-28`} value={form.observationPeriod.value} onChange={(e) => set('observationPeriod', 'value', e.target.value)} />{err('obs')}</div>
            <select aria-label="unit" className="input w-32" value={form.observationPeriod.unit} onChange={(e) => set('observationPeriod', 'unit', e.target.value)}>
              <option value="weeks">{t('weeks')}</option><option value="months">{t('months')}</option>
            </select>
          </div>
          <fieldset><legend className="label">{lang === 'te' ? Q.medicationStatus.label.te : Q.medicationStatus.label.en} *</legend>
            <div className="flex flex-wrap gap-4">
              {Q.medicationStatus.options.map((o) => (
                <label key={o.value} className="flex items-center gap-2 text-sm"><input type="radio" name="med" className="accent-brand-700" checked={form.medicationStatus === o.value} onChange={() => setForm({ ...form, medicationStatus: o.value })} />{lang === 'te' ? `${o.te} (${o.en})` : o.en}</label>
              ))}
            </div>{err('med')}
          </fieldset>
        </div>
      )}

      {sec && (
        <div className="space-y-3">
          {showMissing && <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{t('answerAll')} ({missingIn(sec).map((i) => i.n).join(', ')})</div>}
          {sectionItems(sec).map((it) => (
            <QuestionRow key={it.n} item={it} scale={sec.scale} value={resp[it.n]} onChange={(v) => setResp((r) => ({ ...r, [it.n]: v }))} invalid={showMissing && resp[it.n] === undefined} />
          ))}
        </div>
      )}

      {step === total - 1 && (
        <div className="card space-y-4">
          <div><label className="label" htmlFor="cm">{t('comments')}</label>
            <textarea id="cm" rows="4" maxLength={2000} className="input" value={form.comments} onChange={(e) => setForm({ ...form, comments: e.target.value })} /></div>
          <Disclaimer />
          <p className="text-sm text-slate-600">{form.student.name} - {form.student.gradeLevel} | {form.teacher.name} | {form.assessmentDate} | 43/43 ✓</p>
          {apiErr && <pre role="alert" className="whitespace-pre-wrap rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{apiErr}</pre>}
        </div>
      )}

      <div className="flex justify-between gap-3">
        <button className="btn-ghost" onClick={prev} disabled={step === 0}>{t('back')}</button>
        {step < total - 1
          ? <button className="btn-primary" onClick={next}>{t('next')}</button>
          : <button className="btn-primary" onClick={submit} disabled={busy}>{t('submit')}</button>}
      </div>
    </div>
  );
}
