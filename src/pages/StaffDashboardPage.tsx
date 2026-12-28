import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDate } from '../lib/format';
import { useLanguage } from '../lib/i18n';
import type { ComplaintSummary, User } from '../types';
import { PriorityText, StatusText } from '../components/StatusText';

interface StaffDashboardPageProps {
  user: User;
  navigate: (to: string) => void;
}

export function StaffDashboardPage({ user, navigate }: StaffDashboardPageProps) {
  const { t, lang, statusLabel } = useLanguage();
  const [stats, setStats] = useState({ total: 0, pendingTasks: 0, inProgress: 0, resolved: 0 });
  const [items, setItems] = useState<ComplaintSummary[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const qs = new URLSearchParams();
    if (search.trim()) qs.set('search', search.trim());
    if (status !== 'all') qs.set('status', status);

    apiRequest<{
      stats: { total: number; pendingTasks: number; inProgress: number; resolved: number };
      items: ComplaintSummary[];
    }>(`/api/staff/complaints?${qs.toString()}`)
      .then((res) => {
        if (!active) return;
        setStats(res.stats);
        setItems(res.items);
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
      <div>
        <h2 className="text-2xl font-bold text-[#173B57] tracking-tight">
          {lang === 'ne' ? 'मर्मत कार्यक्षेत्र' : 'Maintenance Workspace'} — {user.fullName}
        </h2>
        <p className="mt-1 text-sm text-[#475569]">
          {user.department || 'Field Operations'} · {user.address}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t('dashAssignedTasks'), value: stats.total, color: 'text-[#173B57]' },
          { label: t('statusAssigned'), value: stats.pendingTasks, color: 'text-[#1D4ED8]' },
          { label: t('statusInProgress'), value: stats.inProgress, color: 'text-[#0F766E]' },
          { label: t('statusResolved'), value: stats.resolved, color: 'text-[#15803D]' },
        ].map((card) => (
          <div key={card.label} className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <p className="text-xs font-medium text-[#64748B]">{card.label}</p>
            <p className={`mt-2 font-mono-data text-3xl font-semibold ${card.color}`}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-[#173B57]">{t('dashAssignedTasks')}</h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ID / location"
                className="pl-8 pr-3 py-1.5 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Filter assigned tasks by status"
              className="px-3 py-1.5 text-sm border border-[#CBD5E1] rounded-lg bg-white"
            >
              <option value="all">{t('allStatuses')}</option>
              <option value="Assigned">{statusLabel('Assigned')}</option>
              <option value="In Progress">{statusLabel('In Progress')}</option>
              <option value="Resolved">{statusLabel('Resolved')}</option>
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
            <p className="text-sm font-semibold text-[#0F172A]">No assigned tasks found</p>
            <p className="mt-1 text-sm text-[#475569]">
              New work orders will appear here when an administrator assigns them to you.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FA] text-xs text-[#64748B] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-5 py-3 font-medium">Complaint ID</th>
                  <th className="px-5 py-3 font-medium">Problem & Location</th>
                  <th className="px-5 py-3 font-medium">Priority</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Updated</th>
                  <th className="px-5 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {items.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-5 py-3.5 font-mono-data text-xs text-[#173B57] whitespace-nowrap">
                      {row.complaintCode}
                    </td>
                    <td className="px-5 py-3.5 max-w-[300px]">
                      <p className="font-medium text-[#0F172A] truncate">{row.title}</p>
                      <p className="text-xs text-[#64748B] truncate">{row.location}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <PriorityText priority={row.priority} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusText status={row.status} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#475569] whitespace-nowrap">
                      {formatDate(row.updatedAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => navigate(`/issues/${encodeURIComponent(row.complaintCode)}`)}
                        className="text-xs font-semibold text-[#159A91] hover:underline cursor-pointer"
                      >
                        {t('updateTaskAction')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
