import {
  CheckCircle2,
  Clock,
  Eye,
  UserCheck,
  Wrench,
  XCircle,
} from 'lucide-react';
import type { ComplaintPriority, ComplaintStatus } from '../types';
import { useLanguage } from '../lib/i18n';
import { priorityColorClass, statusColorClass } from '../lib/format';

export function StatusText({ status }: { status: ComplaintStatus }) {
  const { statusLabel } = useLanguage();
  const Icon =
    status === 'Resolved'
      ? CheckCircle2
      : status === 'In Progress'
        ? Wrench
        : status === 'Assigned'
          ? UserCheck
          : status === 'Reviewed'
            ? Eye
            : status === 'Rejected'
              ? XCircle
              : Clock;

  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap ${statusColorClass(status)}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {statusLabel(status)}
    </span>
  );
}

export function PriorityText({ priority }: { priority: ComplaintPriority }) {
  const { priorityLabel } = useLanguage();
  return (
    <span className={`text-sm font-medium whitespace-nowrap ${priorityColorClass(priority)}`}>
      {priorityLabel(priority)}
    </span>
  );
}
