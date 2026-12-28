import { useLanguage } from '../lib/i18n';

export function HowItWorksPage({ navigate }: { navigate: (to: string) => void }) {
  const { t, lang } = useLanguage();
  const lifecycle =
    lang === 'ne'
      ? [
          {
            stage: '01',
            status: 'बाँकी (Pending)',
            desc: 'नागरिकले लग-इन गरी शीर्षक, श्रेणी, विवरण, स्थान, वैकल्पिक नक्सा चिन्ह र फोटोसहित गुनासो दर्ता गर्छन्। प्रणालीले छुट्टै आईडी (जस्तै SF-2026-0015) बनाएर व्यवस्थापकलाई सूचित गर्छ।',
          },
          {
            stage: '02',
            status: 'समीक्षा गरिएको (Reviewed)',
            desc: 'व्यवस्थापकले गुनासोको जाँच गरी प्राथमिकता निर्धारण गर्छन् र नागरिकले देख्ने गरी समीक्षा टिप्पणी राख्छन्।',
          },
          {
            stage: '03',
            status: 'खटाइएको (Assigned)',
            desc: 'सम्बन्धित मर्मत कर्मचारी (खानेपानी, सडक वा विद्युत टोली) लाई गुनासो जिम्मा दिइन्छ र तुरुन्त सूचना पठाइन्छ।',
          },
          {
            stage: '04',
            status: 'प्रगतिमा (In Progress)',
            desc: 'खटाइएका कर्मचारी स्थलगत निरीक्षणमा पुगेर मर्मत कार्य सुरु गर्छन् र प्रगति विवरण अद्यावधिक गर्छन्।',
          },
          {
            stage: '05',
            status: 'समाधान भएको (Resolved)',
            desc: 'काम सकिएपछि कर्मचारीले समाधान विवरण र वैकल्पिक प्रमाण फोटो अपलोड गर्छन्। गुनासो पारदर्शी रूपमा सम्पन्न हुन्छ।',
          },
          {
            stage: '06',
            status: 'अस्वीकृत (Rejected)',
            desc: 'गुनासो कार्यक्षेत्र बाहिर परे वा दोहोरिए व्यवस्थापकले स्पष्ट कारणसहित अस्वीकृत गरी उजुरीकर्तालाई सूचित गर्छन्।',
          },
        ]
      : [
          {
            stage: '01',
            status: 'Pending',
            desc: 'A resident signs in, completes the complaint form with title, category, description, location, optional map pin, and photograph. The system assigns a unique ID (e.g., SF-2026-0015) and alerts administrators.',
          },
          {
            stage: '02',
            status: 'Reviewed',
            desc: 'An administrator inspects the submission, checks category and priority, verifies jurisdiction, and records initial remarks visible to the reporting resident.',
          },
          {
            stage: '03',
            status: 'Assigned',
            desc: 'The ticket is routed to an active maintenance specialist (Water & Drainage, Roads & Sanitation, or Electrical & Streetlights). The staff member receives an instant notification.',
          },
          {
            stage: '04',
            status: 'In Progress',
            desc: 'The assigned field crew arrives on site, begins repairs, and logs progress updates directly into the complaint timeline.',
          },
          {
            stage: '05',
            status: 'Resolved',
            desc: 'Upon completion, staff submit resolution remarks and an optional completion photo. The complaint closes transparently and contributes to monthly resolution analytics.',
          },
          {
            stage: '06',
            status: 'Rejected (if invalid)',
            desc: 'If a submission falls outside municipal jurisdiction or duplicates an existing request, administrators mark it Rejected with a mandatory explanation sent to the resident.',
          },
        ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      <div className="max-w-3xl">
        <p className="text-sm font-medium text-[#159A91] mb-2">{t('hiwKicker')}</p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#173B57] tracking-tight">
          {t('hiwTitle')}
        </h1>
        <p className="mt-4 text-base text-[#475569] leading-relaxed">{t('hiwSubtitle')}</p>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
        {lifecycle.map((item) => (
          <div key={item.stage} className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            <div className="sm:col-span-3">
              <p className="font-mono-data text-xs font-semibold text-[#159A91]">{item.stage}</p>
              <h2 className="mt-1 text-lg font-semibold text-[#173B57]">{item.status}</h2>
            </div>
            <p className="sm:col-span-9 text-sm text-[#475569] leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>

      <div className="bg-[#EEF5F7] border border-[#CBD5E1] rounded-xl p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h3 className="text-lg font-semibold text-[#173B57]">{t('hiwCtaTitle')}</h3>
          <p className="mt-1 text-sm text-[#475569]">{t('hiwCtaSubtitle')}</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/report')}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#173B57] hover:bg-[#102B40] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t('navReport')}
        </button>
      </div>
    </div>
  );
}
