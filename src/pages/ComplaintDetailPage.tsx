import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, Clock, Upload, X } from 'lucide-react';
import { ApiError, apiRequest } from '../lib/api';
import { COMPLAINT_STATUSES, formatDateTime } from '../lib/format';
import type { ComplaintDetail, ComplaintStatus, User } from '../types';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { LocationMap } from '../components/LocationMap';
import { PriorityText, StatusText } from '../components/StatusText';

interface ComplaintDetailPageProps {
  idOrCode: string;
  user: User | null;
  navigate: (to: string) => void;
  onUpdated?: () => void;
}

const PIPELINE: ComplaintStatus[] = ['Pending', 'Reviewed', 'Assigned', 'In Progress', 'Resolved'];

export function ComplaintDetailPage({
  idOrCode,
  user,
  navigate,
  onUpdated,
}: ComplaintDetailPageProps) {
  const [complaint, setComplaint] = useState<ComplaintDetail | null>(null);
  const [staffList, setStaffList] = useState<Array<{ id: number; fullName: string; department: string | null; isActive: boolean }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Admin / Staff update states
  const [status, setStatus] = useState<ComplaintStatus>('Pending');
  const [assignedStaffId, setAssignedStaffId] = useState<string>('');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [assignmentNote, setAssignmentNote] = useState('');
  const [resolutionRemarks, setResolutionRemarks] = useState('');
  const [resPhotoDataUrl, setResPhotoDataUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function loadDetail() {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ complaint: ComplaintDetail }>(
        `/api/public/complaints/${encodeURIComponent(idOrCode)}`,
      );
      setComplaint(res.complaint);
      setStatus(res.complaint.status);
      setAssignedStaffId(res.complaint.assignedStaffId ? String(res.complaint.assignedStaffId) : '');
      setAdminRemarks(res.complaint.adminRemarks ?? '');
      setRejectionReason(res.complaint.rejectionReason ?? '');
      setResolutionRemarks(res.complaint.resolutionRemarks ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load complaint details.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDetail();
  }, [idOrCode]);

  useEffect(() => {
    if (user?.role === 'admin') {
      apiRequest<{
        users: Array<{ id: number; fullName: string; department: string | null; isActive: boolean }>;
      }>('/api/admin/users?role=staff&status=active')
        .then((res) => setStaffList(res.users))
        .catch(() => {});
    }
  }, [user?.role]);

  function handleResPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type.toLowerCase())) {
      setFeedback({ type: 'err', text: 'Only JPG, PNG, and WEBP images are allowed.' });
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setFeedback({ type: 'err', text: 'Resolution photo must be 4 MB or smaller.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setResPhotoDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleAdminUpdate(e: FormEvent) {
    e.preventDefault();
    if (!complaint) return;
    setFeedback(null);
    if (status === 'Rejected' && !rejectionReason.trim()) {
      setFeedback({ type: 'err', text: 'Please provide a rejection reason.' });
      return;
    }
    setSaving(true);
    try {
      const res = await apiRequest<{ message: string }>(`/api/admin/complaints/${complaint.id}`, {
        method: 'PATCH',
        body: {
          status,
          assignedStaffId: assignedStaffId ? Number(assignedStaffId) : null,
          adminRemarks: adminRemarks.trim() || null,
          rejectionReason: rejectionReason.trim() || null,
          assignmentNote: assignmentNote.trim() || null,
          resolutionRemarks: resolutionRemarks.trim() || null,
          resolutionPhotoDataUrl: resPhotoDataUrl,
        },
      });
      setResPhotoDataUrl(null);
      setAssignmentNote('');
      setFeedback({ type: 'ok', text: res.message });
      onUpdated?.();
      await loadDetail();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Unable to update complaint.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleStaffUpdate(e: FormEvent) {
    e.preventDefault();
    if (!complaint) return;
    setFeedback(null);
    setSaving(true);
    try {
      const res = await apiRequest<{ message: string }>(`/api/staff/complaints/${complaint.id}`, {
        method: 'PATCH',
        body: {
          status: status === 'Assigned' || status === 'In Progress' || status === 'Resolved' ? status : 'In Progress',
          resolutionRemarks: resolutionRemarks.trim() || null,
          resolutionPhotoDataUrl: resPhotoDataUrl,
        },
      });
      setResPhotoDataUrl(null);
      setFeedback({ type: 'ok', text: res.message });
      onUpdated?.();
      await loadDetail();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Unable to update task.',
      });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 space-y-6 animate-pulse">
        <div className="h-8 bg-[#E2E8F0] rounded w-1/3" />
        <div className="h-64 bg-[#E2E8F0] rounded-xl" />
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-[#173B57]">Complaint unavailable</h2>
        <p className="mt-2 text-sm text-[#475569]">{error || 'Record not found.'}</p>
        <button
          type="button"
          onClick={() => navigate(user ? (user.role === 'admin' ? '/admin/complaints' : user.role === 'staff' ? '/staff' : '/dashboard') : '/issues')}
          className="mt-6 px-4 py-2 text-sm font-semibold text-white bg-[#173B57] rounded-lg cursor-pointer"
        >
          Go back
        </button>
      </div>
    );
  }

  const currentStageIndex = PIPELINE.indexOf(complaint.status);
  const canStaffManage = user?.role === 'staff' && complaint.assignedStaffId === user.id;
  const canAdminManage = user?.role === 'admin';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <button
        type="button"
        onClick={() => window.history.back()}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#173B57] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      {/* Header card */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-[#64748B]">
              <span className="font-mono-data font-medium text-[#173B57]">
                {complaint.complaintCode}
              </span>
              <span aria-hidden="true"> · </span>
              <span>{complaint.categoryName}</span>
              <span aria-hidden="true"> · </span>
              <span>Submitted {formatDateTime(complaint.createdAt)}</span>
            </p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
              {complaint.title}
            </h1>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <PriorityText priority={complaint.priority} />
            <StatusText status={complaint.status} />
          </div>
        </div>

        {/* Visual Progress Pipeline */}
        {complaint.status !== 'Rejected' ? (
          <div className="mt-8 pt-6 border-t border-[#E2E8F0]">
            <div className="grid grid-cols-5 gap-2">
              {PIPELINE.map((stage, idx) => {
                const done = idx <= currentStageIndex;
                return (
                  <div key={stage} className="flex flex-col gap-2">
                    <div
                      className={`h-2 rounded-full ${
                        done ? 'bg-[#159A91]' : 'bg-[#E2E8F0]'
                      }`}
                    />
                    <span
                      className={`text-xs font-medium truncate ${
                        done ? 'text-[#173B57]' : 'text-[#94A3B8]'
                      }`}
                    >
                      {stage}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-6 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-4">
            <p className="text-sm font-semibold text-[#991B1B]">Complaint Rejected</p>
            <p className="mt-1 text-sm text-[#7F1D1D]">
              {complaint.rejectionReason || 'No rejection reason recorded.'}
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left main details */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-[#173B57]">Description</h2>
              <p className="mt-2 text-sm text-[#334155] leading-relaxed whitespace-pre-line">
                {complaint.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#E2E8F0] text-sm">
              <div>
                <p className="text-xs text-[#64748B]">Location</p>
                <p className="mt-0.5 font-medium text-[#0F172A]">{complaint.location}</p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Assigned Staff</p>
                <p className="mt-0.5 font-medium text-[#0F172A]">
                  {complaint.assignedStaffName
                    ? `${complaint.assignedStaffName}${complaint.assignedStaffDepartment ? ` (${complaint.assignedStaffDepartment})` : ''}`
                    : 'Not yet assigned'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Reported By</p>
                <p className="mt-0.5 font-medium text-[#0F172A]">{complaint.reporterName}</p>
                {complaint.reporterEmail && (
                  <p className="text-xs text-[#64748B]">{complaint.reporterEmail}</p>
                )}
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Incident Date</p>
                <p className="mt-0.5 font-medium text-[#0F172A]">
                  {formatDateTime(complaint.incidentAt)}
                </p>
              </div>
            </div>

            {(complaint.adminRemarks || complaint.resolutionRemarks) && (
              <div className="pt-4 border-t border-[#E2E8F0] space-y-4">
                {complaint.adminRemarks && (
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">Administrator Remarks</p>
                    <p className="mt-1 text-sm text-[#334155]">{complaint.adminRemarks}</p>
                  </div>
                )}
                {complaint.resolutionRemarks && (
                  <div>
                    <p className="text-xs font-medium text-[#15803D]">Resolution Details</p>
                    <p className="mt-1 text-sm text-[#334155]">{complaint.resolutionRemarks}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Photographs */}
          {(complaint.photoUrl || complaint.resolutionPhotoUrl) && (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {complaint.photoUrl && (
                <div>
                  <h3 className="text-sm font-semibold text-[#173B57] mb-2">Reported Photo</h3>
                  <div className="aspect-[4/3] rounded-lg overflow-hidden border border-[#E2E8F0] bg-[#EEF2F6]">
                    <ImageWithFallback
                      src={complaint.photoUrl}
                      alt={`Problem photo for ${complaint.complaintCode}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              )}
              {complaint.resolutionPhotoUrl && (
                <div>
                  <h3 className="text-sm font-semibold text-[#15803D] mb-2">Resolution Photo</h3>
                  <div className="aspect-[4/3] rounded-lg overflow-hidden border border-[#E2E8F0] bg-[#EEF2F6]">
                    <ImageWithFallback
                      src={complaint.resolutionPhotoUrl}
                      alt={`Resolution photo for ${complaint.complaintCode}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Location Map */}
          {complaint.latitude !== null && complaint.longitude !== null && (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#173B57]">Map Location</h2>
                <span className="font-mono-data text-xs text-[#64748B]">
                  {complaint.latitude.toFixed(5)}, {complaint.longitude.toFixed(5)}
                </span>
              </div>
              <LocationMap
                latitude={complaint.latitude}
                longitude={complaint.longitude}
                heightClass="h-64"
              />
            </div>
          )}
        </div>

        {/* Right column: Role controls + Timeline */}
        <div className="lg:col-span-5 space-y-6">
          {/* Admin Management Panel */}
          {canAdminManage && (
            <form
              onSubmit={handleAdminUpdate}
              className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4"
            >
              <h2 className="text-base font-semibold text-[#173B57]">Manage Complaint</h2>
              {feedback && (
                <div
                  className={`rounded-lg px-3.5 py-2.5 text-sm border ${
                    feedback.type === 'ok'
                      ? 'bg-[#F0FDF4] border-[#86EFAC] text-[#166534]'
                      : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <div>
                <label htmlFor="adm-status" className="block text-xs font-medium text-[#475569] mb-1">
                  Status
                </label>
                <select
                  id="adm-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ComplaintStatus)}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
                >
                  {COMPLAINT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="adm-staff" className="block text-xs font-medium text-[#475569] mb-1">
                  Assign Maintenance Staff
                </label>
                <select
                  id="adm-staff"
                  value={assignedStaffId}
                  onChange={(e) => setAssignedStaffId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
                >
                  <option value="">Unassigned</option>
                  {staffList.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.fullName} {st.department ? `— ${st.department}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {assignedStaffId && (
                <div>
                  <label htmlFor="adm-note" className="block text-xs font-medium text-[#475569] mb-1">
                    Assignment note
                  </label>
                  <input
                    id="adm-note"
                    type="text"
                    value={assignmentNote}
                    onChange={(e) => setAssignmentNote(e.target.value)}
                    placeholder="Instructions for maintenance crew"
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
              )}

              <div>
                <label htmlFor="adm-remarks" className="block text-xs font-medium text-[#475569] mb-1">
                  Administrator remarks
                </label>
                <textarea
                  id="adm-remarks"
                  rows={2}
                  value={adminRemarks}
                  onChange={(e) => setAdminRemarks(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                />
              </div>

              {status === 'Rejected' && (
                <div>
                  <label htmlFor="adm-rej" className="block text-xs font-medium text-[#B91C1C] mb-1">
                    Rejection reason (required)
                  </label>
                  <textarea
                    id="adm-rej"
                    rows={2}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#FCA5A5] rounded-lg"
                    placeholder="Explain clearly why this complaint is rejected"
                  />
                </div>
              )}

              {status === 'Resolved' && (
                <div>
                  <label htmlFor="adm-res" className="block text-xs font-medium text-[#15803D] mb-1">
                    Resolution remarks
                  </label>
                  <textarea
                    id="adm-res"
                    rows={2}
                    value={resolutionRemarks}
                    onChange={(e) => setResolutionRemarks(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#173B57] hover:bg-[#102B40] rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving update...' : 'Save Changes'}
              </button>
            </form>
          )}

          {/* Staff Work Update Panel */}
          {canStaffManage && (
            <form
              onSubmit={handleStaffUpdate}
              className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4"
            >
              <h2 className="text-base font-semibold text-[#173B57]">Update Assigned Task</h2>
              {feedback && (
                <div
                  className={`rounded-lg px-3.5 py-2.5 text-sm border ${
                    feedback.type === 'ok'
                      ? 'bg-[#F0FDF4] border-[#86EFAC] text-[#166534]'
                      : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <div>
                <label htmlFor="st-status" className="block text-xs font-medium text-[#475569] mb-1">
                  Task Status
                </label>
                <select
                  id="st-status"
                  value={status === 'Assigned' || status === 'In Progress' || status === 'Resolved' ? status : 'In Progress'}
                  onChange={(e) => setStatus(e.target.value as ComplaintStatus)}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
                >
                  <option value="Assigned">Assigned</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>

              <div>
                <label htmlFor="st-remarks" className="block text-xs font-medium text-[#475569] mb-1">
                  Work progress / completion remarks
                </label>
                <textarea
                  id="st-remarks"
                  rows={3}
                  value={resolutionRemarks}
                  onChange={(e) => setResolutionRemarks(e.target.value)}
                  placeholder="Describe repair work completed or materials needed"
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Upload resolution photo (optional)
                </label>
                {resPhotoDataUrl ? (
                  <div className="flex items-center gap-3 p-2 border border-[#E2E8F0] rounded-lg">
                    <img src={resPhotoDataUrl} alt="Resolution preview" className="w-16 h-12 object-cover rounded" />
                    <span className="text-xs text-[#475569] flex-1">Ready to upload</span>
                    <button type="button" onClick={() => setResPhotoDataUrl(null)} className="text-[#B91C1C]">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#173B57] border border-[#CBD5E1] rounded-lg hover:bg-[#F5F7FA] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Choose image
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleResPhoto} className="sr-only" />
                  </label>
                )}
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#159A91] hover:bg-[#107C75] rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Updating task...' : 'Save Task Update'}
              </button>
            </form>
          )}

          {/* Status History Timeline */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
            <h2 className="text-base font-semibold text-[#173B57] mb-5">Status Timeline</h2>
            {complaint.history.length === 0 ? (
              <p className="text-sm text-[#64748B]">No updates recorded yet.</p>
            ) : (
              <ol className="space-y-5">
                {complaint.history.map((h, i) => {
                  const isLast = i === complaint.history.length - 1;
                  return (
                    <li key={h.id} className="relative pl-7">
                      {!isLast && (
                        <span
                          className="absolute left-[9px] top-6 bottom-[-20px] w-px bg-[#E2E8F0]"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={`absolute left-0 top-0.5 w-5 h-5 rounded-full flex items-center justify-center ${
                          h.newStatus === 'Resolved'
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : h.newStatus === 'Rejected'
                              ? 'bg-[#FEE2E2] text-[#B91C1C]'
                              : 'bg-[#EEF5F7] text-[#173B57]'
                        }`}
                        aria-hidden="true"
                      >
                        {h.newStatus === 'Resolved' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                      </span>
                      <div className="text-sm">
                        <p className="font-semibold text-[#0F172A]">{h.newStatus}</p>
                        {h.remarks && <p className="mt-0.5 text-[#475569]">{h.remarks}</p>}
                        <p className="mt-1 text-xs text-[#64748B]">
                          {h.changedByName} · {formatDateTime(h.createdAt)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
