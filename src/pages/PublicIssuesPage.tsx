import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { COMPLAINT_STATUSES, formatDate } from '../lib/format';
import { useLanguage } from '../lib/i18n';
import type { Category, ComplaintSummary } from '../types';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { PriorityText, StatusText } from '../components/StatusText';

interface PublicIssuesPageProps {
  navigate: (to: string) => void;
  initialCategory?: string;
}

export function PublicIssuesPage({ navigate, initialCategory = 'all' }: PublicIssuesPageProps) {
  const { t, statusLabel } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<ComplaintSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(initialCategory || 'all');
  const [status, setStatus] = useState('all');
  const [location, setLocation] = useState('');

  useEffect(() => {
    setCategory(initialCategory || 'all');
    setPage(1);
  }, [initialCategory]);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/api/categories')
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const qs = new URLSearchParams();
    qs.set('page', String(page));
    qs.set('pageSize', '8');
    if (search.trim()) qs.set('search', search.trim());
    if (category !== 'all') qs.set('category', category);
    if (status !== 'all') qs.set('status', status);
    if (location.trim()) qs.set('location', location.trim());

    apiRequest<{
      items: ComplaintSummary[];
      total: number;
      totalPages: number;
    }>(`/api/public/complaints?${qs.toString()}`)
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setTotal(res.total);
        setTotalPages(res.totalPages);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load public complaints.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, search, category, status, location]);

  function resetFilters() {
    setSearch('');
    setCategory('all');
    setStatus('all');
    setLocation('');
    setPage(1);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[#173B57] tracking-tight">{t('issuesTitle')}</h1>
          <p className="mt-2 text-[#475569]">{t('issuesSubtitle')}</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/report')}
          className="px-4 py-2.5 text-sm font-semibold text-white bg-[#173B57] hover:bg-[#102B40] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t('navReport')}
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 mb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-2">
            <label htmlFor="pub-search" className="block text-xs font-medium text-[#475569] mb-1.5">
              {t('searchLabel')}
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="pub-search"
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={t('searchPh')}
                className="w-full pl-9 pr-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pub-cat" className="block text-xs font-medium text-[#475569] mb-1.5">
              {t('categoryLabel')}
            </label>
            <select
              id="pub-cat"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:border-[#159A91] focus:outline-none"
            >
              <option value="all">{t('allCategories')}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="pub-status" className="block text-xs font-medium text-[#475569] mb-1.5">
              {t('statusLabel')}
            </label>
            <select
              id="pub-status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:border-[#159A91] focus:outline-none"
            >
              <option value="all">{t('allStatuses')}</option>
              {COMPLAINT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {statusLabel(s)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="pub-loc" className="block text-xs font-medium text-[#475569] mb-1.5">
              {t('locationLabel')}
            </label>
            <input
              id="pub-loc"
              type="text"
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                setPage(1);
              }}
              placeholder={t('locationPh')}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs text-[#64748B]">
          <span className="tabular-nums">{total} {t('matchingSuffix')}</span>
          {(search || category !== 'all' || status !== 'all' || location) && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-[#159A91] font-medium hover:underline cursor-pointer"
            >
              {t('clearFilters')}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 rounded-xl border border-[#E2E8F0] bg-white animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-12 text-center">
          <h3 className="text-lg font-semibold text-[#0F172A]">{t('noIssuesFound')}</h3>
          <p className="mt-2 text-sm text-[#475569]">{t('noIssuesHint')}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 px-4 py-2 text-sm font-medium text-[#173B57] border border-[#CBD5E1] rounded-lg hover:bg-[#F5F7FA] cursor-pointer"
          >
            {t('resetFilters')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(`/issues/${encodeURIComponent(item.complaintCode)}`)}
              className="text-left flex flex-col sm:flex-row rounded-xl border border-[#E2E8F0] bg-white overflow-hidden hover:border-[#159A91] transition-colors cursor-pointer"
            >
              {item.photoUrl && (
                <div className="sm:w-40 h-40 sm:h-auto shrink-0 bg-[#EEF2F6] border-b sm:border-b-0 sm:border-r border-[#E2E8F0]">
                  <ImageWithFallback
                    src={item.photoUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col justify-between min-w-0">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                    <span className="font-mono-data">{item.complaintCode}</span>
                    <span>{formatDate(item.createdAt)}</span>
                  </div>
                  <h2 className="mt-1.5 text-base font-semibold text-[#0F172A] leading-snug">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#475569] line-clamp-2">{item.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#475569] truncate">
                    {item.categoryName} · {item.location}
                  </span>
                  <div className="flex items-center gap-3">
                    <PriorityText priority={item.priority} />
                    <StatusText status={item.status} />
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-between border-t border-[#E2E8F0] pt-5">
          <p className="text-sm text-[#475569] tabular-nums">
            Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-[#334155] border border-[#CBD5E1] bg-white rounded-lg hover:bg-[#F5F7FA] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-[#334155] border border-[#CBD5E1] bg-white rounded-lg hover:bg-[#F5F7FA] disabled:opacity-40 cursor-pointer"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
