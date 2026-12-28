import { useLanguage } from '../lib/i18n';

export function LanguageSwitch() {
  const { lang, setLang, t } = useLanguage();

  return (
    <div
      className="inline-flex items-center p-0.5 rounded-lg bg-[#EEF2F6] border border-[#E2E8F0] shrink-0"
      role="group"
      aria-label={t('langSwitchLabel')}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
          lang === 'en'
            ? 'bg-white text-[#173B57] shadow-sm'
            : 'text-[#475569] hover:text-[#173B57]'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('ne')}
        aria-pressed={lang === 'ne'}
        className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
          lang === 'ne'
            ? 'bg-white text-[#173B57] shadow-sm'
            : 'text-[#475569] hover:text-[#173B57]'
        }`}
      >
        नेपाली
      </button>
    </div>
  );
}
