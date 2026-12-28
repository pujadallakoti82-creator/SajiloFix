import { useEffect, useState } from 'react';
import { PlusCircle, Search } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { COMPLAINT_STATUSES, formatDate } from '../lib/format';
import { useLanguage } from '../lib/i18n';
import type { ComplaintSummary, NotificationItem, User } from '../types';
import { StatusText } from '../components/StatusText';

interface CitizenDashboardPageProps {
  user: User;
  navigate: (to: string) => void;
}

export function CitizenDashboardPage({ user, navigate }: CitizenDashboardPageProps) {
  const { t, statusLabel } = useLanguage();
  const [stats, setStats] = useState({ total: 0, pending: 0, inProgress: 0, resolved: 0 });
  const [items, setItems] = useState<ComplaintSummary[]>([]);
  const [notifs, setNotifs] = useState<NotificationItem[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const qs = new URLSearchParams();
    if (search.trim()) qs.set('search', search.trim());
    if (status !== 'all') qs.set('status', status);

    Promise.all([
      apiRequest<{
        stats: { total: number; pending: number; inProgress: number; resolved: number };
        items: ComplaintSummary[];
      }>(`/api/complaints/mine?${qs.toString()}`),
      apiRequest<{ notifications: NotificationItem[] }>('/api/notifications'),
    ])
      .then(([mine, nf]) => {
        if (!active) return;
        setStats(mine.stats);
        setItems(mine.items);
        setNotifs(nf.notifications.slice(0, 4));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, status]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#173B57] tracking-tight">
            {t('welcomeBack')}, {user.fullName.split(' ')[0]}
          </h2>
          <p className="mt-1 text-sm text-[#475569]">{t('citizenSubtitle')}</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/report')}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#173B57] hover:bg-[#102B40] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          {t('reportNewBtn')}
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t('statMyTotal'), value: stats.total, color: 'text-[#173B57]' },
          { label: t('statMyPending'), value: stats.pending, color: 'text-[#B45309]' },
          { label: t('statMyProgress'), value: stats.inProgress, color: 'text-[#0F766E]' },
          { label: t('statMyResolved'), value: stats.resolved, color: 'text-[#15803D]' },
        ].map((card) => (
          <div key={card.label} className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <p className="text-xs font-medium text-[#64748B]">{card.label}</p>
            <p className={`mt-2 font-mono-data text-3xl font-semibold ${card.color}`}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Complaints Table */}
        <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="p-5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-[#173B57]">{t('myComplaintsTitle')}</h3>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ID / title"
                  className="pl-8 pr-3 py-1.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
                />
              </div>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                aria-label="Filter complaints by status"
                className="px-3 py-1.5 text-sm border border-[#CBD5E1] rounded-lg bg-white"
              >
                <option value="all">{t('allStatuses')}</option>
                {COMPLAINT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {statusLabel(s)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="p-6 space-y-3 animate-pulse">
              {[1, 2, 3].map((k) => (
                <div key={k} className="h-10 bg-[#EEF2F6] rounded" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-[#0F172A]">No complaints found</p>
              <p className="mt-1 text-sm text-[#475569]">
                Submit your first community issue to start tracking its progress.
              </p>
              <button
                type="button"
                onClick={() => navigate('/report')}
                className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#173B57] rounded-lg cursor-pointer"
              >
                Report a Problem
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F5F7FA] text-xs text-[#64748B] border-b border-[#E2E8F0]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Complaint ID</th>
                    <th className="px-5 py-3 font-medium">Problem & Category</th>
                    <th className="px-5 py-3 font-medium">Submitted</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {items.map((row) => (
                    <tr key={row.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-5 py-3.5 font-mono-data text-xs text-[#173B57] whitespace-nowrap">
                        {row.complaintCode}
                      </td>
                      <td className="px-5 py-3.5 max-w-[260px]">
                        <p className="font-medium text-[#0F172A] truncate">{row.title}</p>
                        <p className="text-xs text-[#64748B] truncate">{row.categoryName}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#475569] whitespace-nowrap">
                        {formatDate(row.createdAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusText status={row.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigate(`/issues/${encodeURIComponent(row.complaintCode)}`)}
                          className="text-xs font-semibold text-[#159A91] hover:underline cursor-pointer"
                        >
                          {t('trackAction')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Notifications Preview */}
        <div className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#173B57]">{t('recentUpdatesTitle')}</h3>
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="text-xs font-semibold text-[#159A91] hover:underline cursor-pointer"
            >
              {t('viewAll')}
            </button>
          </div>
          {notifs.length === 0 ? (
            <p className="p-5 text-sm text-[#64748B]">No notifications yet.</p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {notifs.map((n) => (
                <div key={n.id} className={`p-4 ${n.isRead ? '' : 'bg-[#F0F9F8]'}`}>
                  <p className="text-sm font-medium text-[#0F172A]">{n.title}</p>
                  <p className="mt-1 text-xs text-[#475569] line-clamp-2">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
