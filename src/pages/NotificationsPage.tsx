import { useEffect, useState } from 'react';
import { CheckCheck } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatRelativeTime } from '../lib/format';
import type { NotificationItem } from '../types';

interface NotificationsPageProps {
  navigate: (to: string) => void;
  onCountChange: (unread: number) => void;
}

export function NotificationsPage({ navigate, onCountChange }: NotificationsPageProps) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const res = await apiRequest<{ notifications: NotificationItem[]; unreadCount: number }>(
        '/api/notifications',
      );
      setItems(res.notifications);
      onCountChange(res.unreadCount);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function markRead(id: number) {
    await apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' });
    setItems((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, isRead: true } : n));
      onCountChange(next.filter((n) => !n.isRead).length);
      return next;
    });
  }

  async function markAllRead() {
    await apiRequest('/api/notifications/read-all', { method: 'POST' });
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    onCountChange(0);
  }

  const unread = items.filter((i) => !i.isRead).length;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#173B57] tracking-tight">Notifications</h2>
          <p className="mt-1 text-sm text-[#475569]">
            {unread > 0 ? `${unread} unread updates` : 'You are all caught up'}
          </p>
        </div>
        {unread > 0 && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#173B57] border border-[#CBD5E1] bg-white hover:bg-[#F5F7FA] rounded-lg cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" />
            Mark all as read
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-20 bg-white border border-[#E2E8F0] rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-10 text-center">
          <p className="text-base font-semibold text-[#0F172A]">No notifications yet</p>
          <p className="mt-1 text-sm text-[#475569]">
            Updates will appear here when complaints are submitted, reviewed, assigned, or resolved.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
          {items.map((item) => (
            <div
              key={item.id}
              className={`p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                item.isRead ? 'bg-white' : 'bg-[#F0F9F8]'
              }`}
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0F172A]">
                  {item.title}
                  {!item.isRead && (
                    <span className="ml-2 text-xs font-medium text-[#159A91]">New</span>
                  )}
                </p>
                <p className="mt-1 text-sm text-[#475569]">{item.message}</p>
                <p className="mt-1.5 text-xs text-[#64748B]">{formatRelativeTime(item.createdAt)}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {item.complaintCode && (
                  <button
                    type="button"
                    onClick={() => navigate(`/issues/${encodeURIComponent(item.complaintCode!)}`)}
                    className="text-xs font-semibold text-[#173B57] hover:text-[#159A91] cursor-pointer"
                  >
                    View report
                  </button>
                )}
                {!item.isRead && (
                  <button
                    type="button"
                    onClick={() => markRead(item.id)}
                    className="text-xs font-medium text-[#159A91] hover:underline cursor-pointer"
                  >
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
