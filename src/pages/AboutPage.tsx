import { useLanguage } from '../lib/i18n';

export function AboutPage({ navigate }: { navigate: (to: string) => void }) {
  const { t } = useLanguage();
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      <div className="max-w-3xl">
        <p className="text-sm font-medium text-[#159A91] mb-2">{t('aboutKicker')}</p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#173B57] tracking-tight">
          {t('aboutTitle')}
        </h1>
        <p className="mt-4 text-base sm:text-lg text-[#475569] leading-relaxed">
          {t('aboutSubtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
          <h2 className="text-xl font-semibold text-[#173B57]">{t('aboutMissionTitle')}</h2>
          <p className="mt-3 text-sm text-[#475569] leading-relaxed">
            {t('aboutMissionBody')}
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
          <h2 className="text-xl font-semibold text-[#173B57]">{t('aboutVisionTitle')}</h2>
          <p className="mt-3 text-sm text-[#475569] leading-relaxed">
            {t('aboutVisionBody')}
          </p>
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-xl p-8">
        <h2 className="text-xl font-semibold text-[#173B57]">{t('aboutWhoTitle')}</h2>
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 text-sm text-[#475569]">
          <div>
            <h3 className="font-semibold text-[#0F172A]">{t('aboutWho1Title')}</h3>
            <p className="mt-1 leading-relaxed">{t('aboutWho1Body')}</p>
          </div>
          <div>
            <h3 className="font-semibold text-[#0F172A]">{t('aboutWho2Title')}</h3>
            <p className="mt-1 leading-relaxed">{t('aboutWho2Body')}</p>
          </div>
          <div>
            <h3 className="font-semibold text-[#0F172A]">{t('aboutWho3Title')}</h3>
            <p className="mt-1 leading-relaxed">{t('aboutWho3Body')}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <button
          type="button"
          onClick={() => navigate('/report')}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#173B57] hover:bg-[#102B40] rounded-lg cursor-pointer"
        >
          {t('navReport')}
        </button>
        <button
          type="button"
          onClick={() => navigate('/contact')}
          className="px-5 py-2.5 text-sm font-semibold text-[#173B57] border border-[#CBD5E1] bg-white hover:bg-[#F5F7FA] rounded-lg cursor-pointer"
        >
          {t('contactOurTeam')}
        </button>
      </div>
    </div>
  );
}
