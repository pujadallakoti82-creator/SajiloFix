import { useEffect, useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, Download, Plus, Search } from 'lucide-react';
import { ApiError, apiRequest, downloadAuthenticatedCsv } from '../lib/api';
import {
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  formatDate,
  formatDateTime,
} from '../lib/format';
import { useLanguage } from '../lib/i18n';
import type {
  AdminStats,
  Category,
  ComplaintSummary,
  ContactMessageItem,
  User,
} from '../types';
import {
  CategoryBreakdownChart,
  MonthlyComplaintsChart,
} from '../components/AnalyticsCharts';
import { ConfirmModal } from '../components/ConfirmModal';
import { PriorityText, StatusText } from '../components/StatusText';

/* =====================================================
   ADMIN OVERVIEW PAGE
   ===================================================== */
export function AdminOverviewPage({ navigate }: { navigate: (to: string) => void }) {
  const { t, lang } = useLanguage();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<AdminStats>('/api/admin/stats')
      .then((res) => setStats(res))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !stats) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="h-24 bg-white border border-[#E2E8F0] rounded-xl" />
          ))}
        </div>
        <div className="h-72 bg-white border border-[#E2E8F0] rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#173B57] tracking-tight">
            {lang === 'ne' ? 'प्रशासनिक सारांश' : 'Operations Overview'}
          </h2>
          <p className="mt-1 text-sm text-[#475569]">
            {lang === 'ne'
              ? 'SajiloFix का प्रत्यक्ष तथ्याङ्क, मासिक प्रवृत्ति र कर्मचारी कार्यसम्पादन।'
              : 'Live platform metrics, monthly trends, and staff performance across SajiloFix.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void downloadAuthenticatedCsv('/api/admin/complaints/export', 'sajilofix-complaints.csv')}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#173B57] bg-white border border-[#CBD5E1] hover:bg-[#F5F7FA] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          {lang === 'ne' ? 'CSV निर्यात' : 'Export CSV'}
        </button>
      </div>

      {/* Stat Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: lang === 'ne' ? 'कुल प्रयोगकर्ता' : 'Total Users', value: stats.totalUsers, color: 'text-[#173B57]' },
          { label: t('dashComplaints'), value: stats.totalComplaints, color: 'text-[#173B57]' },
          { label: t('statusPending'), value: stats.pending, color: 'text-[#B45309]' },
          { label: t('statusReviewed'), value: stats.reviewed, color: 'text-[#173B57]' },
          { label: t('statusInProgress'), value: stats.inProgress + stats.assigned, color: 'text-[#0F766E]' },
          { label: t('statusResolved'), value: stats.resolved, color: 'text-[#15803D]' },
          { label: t('statusRejected'), value: stats.rejected, color: 'text-[#B91C1C]' },
        ].map((item) => (
          <div key={item.label} className="bg-white border border-[#E2E8F0] rounded-xl p-4">
            <p className="text-xs text-[#64748B] truncate">{item.label}</p>
            <p className={`mt-1.5 font-mono-data text-2xl font-semibold ${item.color}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
          <h3 className="text-base font-semibold text-[#173B57] mb-4">Monthly Complaint Volume</h3>
          <MonthlyComplaintsChart data={stats.monthly} />
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
          <h3 className="text-base font-semibold text-[#173B57] mb-4">Category-wise Breakdown</h3>
          <CategoryBreakdownChart data={stats.byCategory} />
        </div>
      </div>

      {/* Staff Performance */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between">
          <h3 className="text-base font-semibold text-[#173B57]">Maintenance Staff Performance</h3>
          <button
            type="button"
            onClick={() => navigate('/admin/users')}
            className="text-xs font-semibold text-[#159A91] hover:underline cursor-pointer"
          >
            Manage staff
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F5F7FA] text-xs text-[#64748B] border-b border-[#E2E8F0]">
              <tr>
                <th className="px-5 py-3 font-medium">Staff Member</th>
                <th className="px-5 py-3 font-medium">Department</th>
                <th className="px-5 py-3 font-medium text-right">Assigned</th>
                <th className="px-5 py-3 font-medium text-right">Active</th>
                <th className="px-5 py-3 font-medium text-right">Resolved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {stats.staffPerformance.map((s) => (
                <tr key={s.id}>
                  <td className="px-5 py-3 font-medium text-[#0F172A]">
                    {s.fullName}
                    {!s.isActive && <span className="ml-2 text-xs text-[#B91C1C]">Inactive</span>}
                  </td>
                  <td className="px-5 py-3 text-[#475569]">{s.department || 'General'}</td>
                  <td className="px-5 py-3 font-mono-data text-right">{s.totalAssigned}</td>
                  <td className="px-5 py-3 font-mono-data text-right text-[#0F766E]">{s.inProgress}</td>
                  <td className="px-5 py-3 font-mono-data text-right text-[#15803D]">{s.resolved}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Complaints & Latest Users */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#173B57]">Recent Complaints</h3>
            <button
              type="button"
              onClick={() => navigate('/admin/complaints')}
              className="text-xs font-semibold text-[#159A91] hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {stats.recentComplaints.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => navigate(`/issues/${encodeURIComponent(c.complaintCode)}`)}
                className="w-full text-left px-5 py-3.5 hover:bg-[#F8FAFC] flex items-center justify-between gap-4 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#0F172A] truncate">{c.title}</p>
                  <p className="text-xs text-[#64748B]">
                    <span className="font-mono-data">{c.complaintCode}</span> · {c.categoryName} · {formatDate(c.createdAt)}
                  </p>
                </div>
                <StatusText status={c.status} />
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="p-5 border-b border-[#E2E8F0]">
            <h3 className="text-base font-semibold text-[#173B57]">Latest Registrations</h3>
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {stats.recentUsers.map((u) => (
              <div key={u.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#0F172A] truncate">{u.fullName}</p>
                  <p className="text-xs text-[#64748B] truncate">{u.email}</p>
                </div>
                <span className="text-xs text-[#475569] capitalize shrink-0">{u.role}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* =====================================================
   ADMIN COMPLAINTS MANAGEMENT PAGE
   ===================================================== */
export function AdminComplaintsPage({ navigate }: { navigate: (to: string) => void }) {
  const { lang, statusLabel, priorityLabel, t } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<ComplaintSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/api/categories')
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  function buildQuery(includePage: boolean) {
    const qs = new URLSearchParams();
    if (includePage) {
      qs.set('page', String(page));
      qs.set('pageSize', '10');
    }
    if (search.trim()) qs.set('search', search.trim());
    if (category !== 'all') qs.set('category', category);
    if (status !== 'all') qs.set('status', status);
    if (priority !== 'all') qs.set('priority', priority);
    if (dateFrom) qs.set('dateFrom', dateFrom);
    if (dateTo) qs.set('dateTo', dateTo);
    return qs.toString();
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<{ items: ComplaintSummary[]; total: number; totalPages: number }>(
      `/api/admin/complaints?${buildQuery(true)}`,
    )
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setTotal(res.total);
        setTotalPages(res.totalPages);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, search, category, status, priority, dateFrom, dateTo]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#173B57] tracking-tight">
            {lang === 'ne' ? 'गुनासो व्यवस्थापन' : 'Complaint Management'}
          </h2>
          <p className="mt-1 text-sm text-[#475569] tabular-nums">
            {total} {t('matchingSuffix')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void downloadAuthenticatedCsv(`/api/admin/complaints/export?${buildQuery(false)}`, 'sajilofix-complaints.csv')}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#173B57] hover:bg-[#102B40] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          {lang === 'ne' ? 'CSV निर्यात' : 'Export CSV'}
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search ID, title, location"
            className="w-full pl-9 pr-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
          />
        </div>

        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
        >
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
        >
          <option value="all">{t('allStatuses')}</option>
          {COMPLAINT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </select>

        <select
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
        >
          <option value="all">{lang === 'ne' ? 'सबै प्राथमिकता' : 'All priorities'}</option>
          {COMPLAINT_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {priorityLabel(p)}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="From date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="w-full px-2 py-2 text-xs border border-[#CBD5E1] rounded-lg"
          />
          <input
            type="date"
            aria-label="To date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="w-full px-2 py-2 text-xs border border-[#CBD5E1] rounded-lg"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((k) => (
              <div key={k} className="h-10 bg-[#EEF2F6] rounded" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="p-10 text-center text-sm text-[#64748B]">No complaints match the current filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FA] text-xs text-[#64748B] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-5 py-3 font-medium">ID</th>
                  <th className="px-5 py-3 font-medium">Title & Location</th>
                  <th className="px-5 py-3 font-medium">Reporter</th>
                  <th className="px-5 py-3 font-medium">Priority</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Assigned Staff</th>
                  <th className="px-5 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {items.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-5 py-3.5 font-mono-data text-xs text-[#173B57] whitespace-nowrap">
                      {c.complaintCode}
                    </td>
                    <td className="px-5 py-3.5 max-w-[260px]">
                      <p className="font-medium text-[#0F172A] truncate">{c.title}</p>
                      <p className="text-xs text-[#64748B] truncate">
                        {c.categoryName} · {c.location}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#475569] whitespace-nowrap">
                      {c.reporterName}
                    </td>
                    <td className="px-5 py-3.5">
                      <PriorityText priority={c.priority} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusText status={c.status} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#475569] whitespace-nowrap">
                      {c.assignedStaffName || 'Unassigned'}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => navigate(`/issues/${encodeURIComponent(c.complaintCode)}`)}
                        className="text-xs font-semibold text-[#159A91] hover:underline cursor-pointer"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-[#475569] tabular-nums">Page {page} of {totalPages}</p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-sm border border-[#CBD5E1] bg-white rounded-lg disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-sm border border-[#CBD5E1] bg-white rounded-lg disabled:opacity-40 cursor-pointer"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* =====================================================
   ADMIN USERS & STAFF MANAGEMENT PAGE
   ===================================================== */
interface AdminUserRow extends User {
  reportedCount: number;
  assignedCount: number;
  resolvedCount: number;
}

export function AdminUsersStaffPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [showCreateStaff, setShowCreateStaff] = useState(false);
  const [staffForm, setStaffForm] = useState({
    fullName: '',
    username: '',
    email: '',
    phone: '',
    address: '',
    department: '',
    password: '',
  });
  const [creating, setCreating] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<AdminUserRow | null>(null);

  async function loadUsers() {
    setLoading(true);
    const qs = new URLSearchParams();
    if (search.trim()) qs.set('search', search.trim());
    if (roleFilter !== 'all') qs.set('role', roleFilter);
    try {
      const res = await apiRequest<{ users: AdminUserRow[] }>(`/api/admin/users?${qs.toString()}`);
      setUsers(res.users);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadUsers();
  }, [search, roleFilter]);

  async function handleCreateStaff(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setCreating(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/admin/staff', {
        method: 'POST',
        body: staffForm,
      });
      setFeedback({ type: 'ok', text: res.message });
      setStaffForm({ fullName: '', username: '', email: '', phone: '', address: '', department: '', password: '' });
      setShowCreateStaff(false);
      await loadUsers();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Unable to create staff account.',
      });
    } finally {
      setCreating(false);
    }
  }

  async function toggleActive(target: AdminUserRow) {
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>(`/api/admin/users/${target.id}/status`, {
        method: 'PATCH',
        body: { isActive: !target.isActive },
      });
      setFeedback({ type: 'ok', text: res.message });
      setConfirmTarget(null);
      await loadUsers();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Action failed.',
      });
      setConfirmTarget(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#173B57] tracking-tight">Users & Maintenance Staff</h2>
          <p className="mt-1 text-sm text-[#475569]">Manage citizen accounts, staff teams, and access status.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateStaff((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#173B57] hover:bg-[#102B40] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Staff Account
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-lg px-4 py-3 text-sm border ${
            feedback.type === 'ok'
              ? 'bg-[#F0FDF4] border-[#86EFAC] text-[#166534]'
              : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {showCreateStaff && (
        <form onSubmit={handleCreateStaff} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-[#173B57]">Create Maintenance Staff Account</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input required placeholder="Full name" value={staffForm.fullName} onChange={(e) => setStaffForm({ ...staffForm, fullName: e.target.value })} className="px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
            <input required placeholder="Username" value={staffForm.username} onChange={(e) => setStaffForm({ ...staffForm, username: e.target.value })} className="px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
            <input required type="email" placeholder="Email" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} className="px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
            <input required placeholder="Phone number" value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} className="px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
            <input required placeholder="Department (e.g. Water & Drainage)" value={staffForm.department} onChange={(e) => setStaffForm({ ...staffForm, department: e.target.value })} className="px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
            <input required placeholder="Depot / Address" value={staffForm.address} onChange={(e) => setStaffForm({ ...staffForm, address: e.target.value })} className="px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" />
            <input required type="password" placeholder="Initial password (8+ chars, A-z, 0-9)" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} className="px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg lg:col-span-2" />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setShowCreateStaff(false)} className="px-4 py-2 text-sm border border-[#CBD5E1] rounded-lg cursor-pointer">
              Cancel
            </button>
            <button type="submit" disabled={creating} className="px-4 py-2 text-sm font-semibold text-white bg-[#159A91] rounded-lg disabled:opacity-60 cursor-pointer">
              {creating ? 'Creating...' : 'Create Staff'}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, username, or email"
            className="w-full pl-9 pr-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
          />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white">
          <option value="all">All roles</option>
          <option value="citizen">Citizens</option>
          <option value="staff">Maintenance Staff</option>
          <option value="admin">Administrators</option>
        </select>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 h-40 animate-pulse bg-[#F8FAFC]" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F7FA] text-xs text-[#64748B] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-5 py-3 font-medium">User</th>
                  <th className="px-5 py-3 font-medium">Role / Department</th>
                  <th className="px-5 py-3 font-medium">Phone</th>
                  <th className="px-5 py-3 font-medium text-right">Reports / Tasks</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#0F172A]">{u.fullName}</p>
                      <p className="text-xs text-[#64748B]">{u.username} · {u.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#475569] capitalize">
                      {u.role}
                      {u.department ? ` · ${u.department}` : ''}
                    </td>
                    <td className="px-5 py-3.5 font-mono-data text-xs text-[#475569]">{u.phone}</td>
                    <td className="px-5 py-3.5 font-mono-data text-xs text-right text-[#475569]">
                      {u.role === 'staff' ? `${u.resolvedCount}/${u.assignedCount} done` : `${u.reportedCount} filed`}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium">
                      <span className={u.isActive ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {u.role !== 'admin' && (
                        <button
                          type="button"
                          onClick={() => setConfirmTarget(u)}
                          className={`text-xs font-semibold cursor-pointer ${
                            u.isActive ? 'text-[#B91C1C] hover:underline' : 'text-[#159A91] hover:underline'
                          }`}
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(confirmTarget)}
        title={confirmTarget?.isActive ? 'Deactivate account?' : 'Activate account?'}
        description={
          confirmTarget?.isActive
            ? `${confirmTarget.fullName} will be signed out immediately and unable to log in until reactivated.`
            : `${confirmTarget?.fullName} will regain access to SajiloFix.`
        }
        danger={Boolean(confirmTarget?.isActive)}
        confirmLabel={confirmTarget?.isActive ? 'Deactivate' : 'Activate'}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={() => confirmTarget && void toggleActive(confirmTarget)}
      />
    </div>
  );
}

/* =====================================================
   ADMIN CONTACT MESSAGES PAGE
   ===================================================== */
export function AdminMessagesPage() {
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ messages: ContactMessageItem[] }>('/api/admin/messages')
      .then((res) => setMessages(res.messages))
      .finally(() => setLoading(false));
  }, []);

  async function toggleRead(msg: ContactMessageItem) {
    await apiRequest(`/api/admin/messages/${msg.id}/read`, {
      method: 'PATCH',
      body: { isRead: !msg.isRead },
    });
    setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, isRead: !m.isRead } : m)));
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#173B57] tracking-tight">Contact Messages</h2>
        <p className="mt-1 text-sm text-[#475569]">Review public inquiries submitted through the Contact Us form.</p>
      </div>

      {loading ? (
        <div className="h-40 bg-white border border-[#E2E8F0] rounded-xl animate-pulse" />
      ) : messages.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-10 text-center text-sm text-[#64748B]">
          No contact inquiries received yet.
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
          {messages.map((m) => (
            <div key={m.id} className={`p-6 space-y-2 ${m.isRead ? '' : 'bg-[#F0F9F8]'}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-base font-semibold text-[#0F172A]">
                    {m.subject}
                    {!m.isRead && <span className="ml-2 text-xs font-medium text-[#159A91]">Unread</span>}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {m.name} ({m.email}) · {formatDateTime(m.createdAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void toggleRead(m)}
                  className="text-xs font-semibold text-[#173B57] hover:text-[#159A91] cursor-pointer"
                >
                  {m.isRead ? 'Mark unread' : 'Mark as read'}
                </button>
              </div>
              <p className="text-sm text-[#334155] leading-relaxed">{m.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
