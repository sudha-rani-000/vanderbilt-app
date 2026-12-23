import { useLang } from '../i18n.jsx';

export default function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div role="group" aria-label="Language" className="inline-flex overflow-hidden rounded-lg border border-white/40 text-sm">
      {[['en', 'English'], ['te', 'తెలుగు']].map(([k, label]) => (
        <button key={k} onClick={() => setLang(k)} aria-pressed={lang === k}
          className={`px-3 py-1 ${lang === k ? 'bg-white text-brand-700 font-semibold' : 'bg-transparent text-white hover:bg-white/10'}`}>{label}</button>
      ))}
    </div>
  );
}
