import type { ComplaintPriority, ComplaintStatus } from '../types';

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatRelativeTime(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min}m ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(iso);
}

export const COMPLAINT_STATUSES: ComplaintStatus[] = [
  'Pending',
  'Reviewed',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
];

export const COMPLAINT_PRIORITIES: ComplaintPriority[] = [
  'Low',
  'Medium',
  'High',
  'Critical',
];

export function statusColorClass(status: ComplaintStatus): string {
  switch (status) {
    case 'Resolved':
      return 'text-[#15803D]';
    case 'In Progress':
      return 'text-[#0F766E]';
    case 'Assigned':
      return 'text-[#1D4ED8]';
    case 'Reviewed':
      return 'text-[#173B57]';
    case 'Pending':
      return 'text-[#B45309]';
    case 'Rejected':
      return 'text-[#B91C1C]';
  }
}

export function priorityColorClass(priority: ComplaintPriority): string {
  switch (priority) {
    case 'Critical':
      return 'text-[#B91C1C]';
    case 'High':
      return 'text-[#C2410C]';
    case 'Medium':
      return 'text-[#173B57]';
    case 'Low':
      return 'text-[#475569]';
  }
}
