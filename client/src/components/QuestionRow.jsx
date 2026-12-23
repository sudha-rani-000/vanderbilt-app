import { useLang, questions as Q } from '../i18n.jsx';

/** One original question with its original response scale. Telugu shows primary with English original beneath. */
export default function QuestionRow({ item, scale, value, onChange, invalid }) {
  const { lang } = useLang();
  const opts = scale === 'symptom' ? Q.symptomScale : Q.performanceScale;
  const name = `q${item.n}`;
  return (
    <fieldset className={`rounded-lg border p-3 ${invalid ? 'border-red-400 bg-red-50' : 'border-slate-200'}`} aria-invalid={invalid}>
      <legend className="sr-only">{item.n}. {item.en}</legend>
      <div className="mb-2 flex gap-2">
        <span className="font-semibold text-brand-700">{item.n}.</span>
        <div>
          <div className="text-sm font-medium">{lang === 'te' ? item.te : item.en}</div>
          {lang === 'te' && <div className="text-xs text-slate-500">{item.en}</div>}
        </div>
      </div>
      <div className={`grid gap-2 ${scale === 'symptom' ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-5'}`}>
        {opts.map((o) => (
          <label key={o.value} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2 py-2 text-xs sm:text-sm ${value === o.value ? 'border-brand-600 bg-brand-50 font-semibold' : 'border-slate-300 hover:bg-slate-50'}`}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="accent-brand-700" />
            <span><span className="font-mono">{o.value}</span> {lang === 'te' ? o.te : o.en}{lang === 'te' && <span className="block text-[10px] font-normal text-slate-500">{o.en}</span>}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
