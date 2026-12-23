import { useLang } from '../i18n.jsx';
export default function Disclaimer() {
  const { t } = useLang();
  return <div role="note" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">{t('disclaimer')}</div>;
}
