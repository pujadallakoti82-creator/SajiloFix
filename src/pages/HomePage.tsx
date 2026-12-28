import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Droplets,
  HelpCircle,
  LampDesk,
  Route,
  Trash2,
  Waves,
  Wifi,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDate } from '../lib/format';
import { useLanguage } from '../lib/i18n';
import type { Category, ComplaintSummary, PublicStats } from '../types';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { StatusText } from '../components/StatusText';

const HERO_IMAGE = '/src/assets/images/hero_community_city_1798444425221.jpg';

function CategoryIcon({ name }: { name: string }) {
  const cls = 'w-5 h-5 text-[#159A91]';
  switch (name) {
    case 'droplets':
      return <Droplets className={cls} aria-hidden="true" />;
    case 'zap':
      return <Zap className={cls} aria-hidden="true" />;
    case 'route':
      return <Route className={cls} aria-hidden="true" />;
    case 'trash-2':
      return <Trash2 className={cls} aria-hidden="true" />;
    case 'waves':
      return <Waves className={cls} aria-hidden="true" />;
    case 'lamp-desk':
      return <LampDesk className={cls} aria-hidden="true" />;
    case 'building-2':
      return <Building2 className={cls} aria-hidden="true" />;
    case 'wifi':
      return <Wifi className={cls} aria-hidden="true" />;
    default:
      return <HelpCircle className={cls} aria-hidden="true" />;
  }
}

export function HomePage({ navigate }: { navigate: (to: string) => void }) {
  const { t } = useLanguage();
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [recentIssues, setRecentIssues] = useState<ComplaintSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<PublicStats>('/api/public/stats'),
      apiRequest<{ categories: Category[] }>('/api/categories'),
      apiRequest<{ items: ComplaintSummary[] }>('/api/public/complaints?page=1&pageSize=6'),
    ])
      .then(([s, c, p]) => {
        if (!active) return;
        setStats(s);
        setCategories(c.categories);
        setRecentIssues(p.items);
      })
      .catch(() => {
        // Keep graceful empty fallbacks if network fails
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const steps = [
    { num: '01', title: t('step1Title'), text: t('step1Text') },
    { num: '02', title: t('step2Title'), text: t('step2Text') },
    { num: '03', title: t('step3Title'), text: t('step3Text') },
    { num: '04', title: t('step4Title'), text: t('step4Text') },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#159A91] mb-3">
                {t('heroKicker')}
              </p>
              <h1
                className="text-[#173B57] font-bold tracking-tight leading-[1.12]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
              >
                {t('heroTitle')}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#475569] leading-relaxed max-w-xl">
                {t('heroSubtitle')}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate('/report')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#173B57] hover:bg-[#102B40] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t('heroCtaPrimary')}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/issues')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#173B57] border border-[#CBD5E1] hover:bg-[#F5F7FA] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t('heroCtaSecondary')}
                </button>
              </div>
              <p className="mt-6 text-xs text-[#64748B]">
                {t('heroFoot')}
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#EEF2F6]">
                <ImageWithFallback
                  src={HERO_IMAGE}
                  alt="Clean tree-lined community civic plaza in warm afternoon light"
                  className="w-full h-full object-cover"
                  fallbackLabel="SajiloFix Community Neighborhood"
                />
              </div>
            </div>
          </div>

          {/* Full-width 4-column live KPI strip */}
          <div className="mt-12 pt-8 border-t border-[#E2E8F0] grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="font-mono-data text-3xl font-semibold text-[#173B57]">
                {loading || !stats ? '—' : stats.totalComplaints}
              </p>
              <p className="mt-1 text-sm text-[#475569]">{t('statTotal')}</p>
            </div>
            <div>
              <p className="font-mono-data text-3xl font-semibold text-[#159A91]">
                {loading || !stats ? '—' : stats.resolvedComplaints}
              </p>
              <p className="mt-1 text-sm text-[#475569]">{t('statResolved')}</p>
            </div>
            <div>
              <p className="font-mono-data text-3xl font-semibold text-[#173B57]">
                {loading || !stats ? '—' : `${stats.resolutionRate}%`}
              </p>
              <p className="mt-1 text-sm text-[#475569]">{t('statRate')}</p>
            </div>
            <div>
              <p className="font-mono-data text-3xl font-semibold text-[#173B57]">
                {loading || !stats ? '—' : `${stats.avgResolutionDays}d`}
              </p>
              <p className="mt-1 text-sm text-[#475569]">{t('statAvg')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#173B57] tracking-tight">
              {t('howTitle')}
            </h2>
            <p className="mt-2 text-[#475569] max-w-2xl">
              {t('howSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/how-it-works')}
            className="text-sm font-semibold text-[#159A91] hover:text-[#107C75] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            {t('howLink')}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 border-t border-[#E2E8F0] pt-8">
          {steps.map((step) => (
            <div key={step.num}>
              <p className="font-mono-data text-sm font-semibold text-[#159A91]">{step.num}</p>
              <h3 className="mt-2 text-lg font-semibold text-[#0F172A]">{step.title}</h3>
              <p className="mt-2 text-sm text-[#475569] leading-relaxed">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Problem Categories */}
      <section className="bg-white border-y border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#173B57] tracking-tight">
              {t('catTitle')}
            </h2>
            <p className="mt-2 text-[#475569]">
              {t('catSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate(`/issues?category=${encodeURIComponent(cat.slug)}`)}
                className="text-left p-5 rounded-xl border border-[#E2E8F0] hover:border-[#159A91] bg-[#F5F7FA]/60 hover:bg-white transition-colors group cursor-pointer"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <CategoryIcon name={cat.iconName} />
                    <h3 className="text-base font-semibold text-[#0F172A] group-hover:text-[#173B57]">
                      {cat.name}
                    </h3>
                  </div>
                  <span className="font-mono-data text-xs text-[#64748B] shrink-0">
                    {cat.totalComplaints ?? 0} {t('reportsSuffix')}
                  </span>
                </div>
                <p className="mt-2.5 text-sm text-[#475569] leading-relaxed">{cat.description}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Recently Reported Public Issues */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#173B57] tracking-tight">
              {t('recentTitle')}
            </h2>
            <p className="mt-2 text-[#475569]">
              {t('recentSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/issues')}
            className="text-sm font-semibold text-[#173B57] hover:text-[#159A91] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            {t('viewAllIssues')}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((k) => (
              <div key={k} className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden animate-pulse">
                <div className="h-44 bg-[#E2E8F0]" />
                <div className="p-5 space-y-3">
                  <div className="h-4 bg-[#E2E8F0] rounded w-2/3" />
                  <div className="h-5 bg-[#E2E8F0] rounded w-full" />
                  <div className="h-4 bg-[#E2E8F0] rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentIssues.map((issue) => (
              <button
                key={issue.id}
                type="button"
                onClick={() => navigate(`/issues/${encodeURIComponent(issue.complaintCode)}`)}
                className="text-left flex flex-col rounded-xl border border-[#E2E8F0] bg-white overflow-hidden hover:border-[#159A91] transition-colors cursor-pointer"
              >
                {issue.photoUrl && (
                  <div className="h-44 w-full bg-[#EEF2F6] overflow-hidden border-b border-[#E2E8F0]">
                    <ImageWithFallback
                      src={issue.photoUrl}
                      alt={issue.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col">
                  <p className="text-xs text-[#64748B]">
                    <span className="font-mono-data">{issue.complaintCode}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{issue.categoryName}</span>
                  </p>
                  <h3 className="mt-2 text-base font-semibold text-[#0F172A] leading-snug">
                    {issue.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#475569] line-clamp-2 flex-1">
                    {issue.description}
                  </p>
                  <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2 text-xs text-[#64748B]">
                    <span className="truncate">{issue.location}</span>
                    <StatusText status={issue.status} />
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">{t('reportedPrefix')} {formatDate(issue.createdAt)}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Community Impact & CTA */}
      <section className="bg-[#173B57] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {t('impactTitle')}
            </h2>
            <p className="mt-4 text-slate-300 leading-relaxed max-w-2xl">
              {t('impactSubtitle')}
            </p>
          </div>
          <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-4">
            <button
              type="button"
              onClick={() => navigate('/report')}
              className="px-6 py-3 text-sm font-semibold text-[#173B57] bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {t('navReport')}
            </button>
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="px-6 py-3 text-sm font-semibold text-white border border-white/30 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {t('navCreateAccount')}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
