import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Upload, X } from 'lucide-react';
import { ApiError, apiRequest } from '../lib/api';
import { COMPLAINT_PRIORITIES } from '../lib/format';
import { useLanguage } from '../lib/i18n';
import type { Category, ComplaintPriority, ComplaintSummary } from '../types';
import { LocationMap } from '../components/LocationMap';

interface ReportProblemPageProps {
  navigate: (to: string) => void;
  onSubmitted: () => void;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_BYTES = 4 * 1024 * 1024;

export function ReportProblemPage({ navigate, onSubmitted }: ReportProblemPageProps) {
  const { t, priorityLabel } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [priority, setPriority] = useState<ComplaintPriority>('Medium');
  const [incidentAt, setIncidentAt] = useState(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  });
  const [isPublic, setIsPublic] = useState(true);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/api/categories')
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.photoDataUrl;
      return next;
    });

    if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
      setFieldErrors((prev) => ({
        ...prev,
        photoDataUrl: 'Only JPG, JPEG, PNG, and WEBP images are allowed.',
      }));
      e.target.value = '';
      return;
    }
    if (file.size > MAX_BYTES) {
      setFieldErrors((prev) => ({
        ...prev,
        photoDataUrl: 'Image size must be 4 MB or smaller.',
      }));
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
        setPhotoName(file.name);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const localErrors: Record<string, string> = {};
    if (title.trim().length < 5) localErrors.title = 'Title must be at least 5 characters.';
    if (!categoryId) localErrors.categoryId = 'Please select a problem category.';
    if (description.trim().length < 15) {
      localErrors.description = 'Please describe the problem in at least 15 characters.';
    }
    if (location.trim().length < 3) localErrors.location = 'Please enter the problem location.';

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await apiRequest<{ complaint: ComplaintSummary; message: string }>(
        '/api/complaints',
        {
          method: 'POST',
          body: {
            title: title.trim(),
            categoryId: Number(categoryId),
            description: description.trim(),
            location: location.trim(),
            latitude,
            longitude,
            priority,
            incidentAt: incidentAt ? new Date(incidentAt).toISOString() : undefined,
            isPublic,
            photoDataUrl,
          },
        },
      );
      onSubmitted();
      navigate(`/issues/${encodeURIComponent(res.complaint.complaintCode)}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError('Could not submit report. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#173B57] tracking-tight">{t('rpTitle')}</h2>
        <p className="mt-1 text-sm text-[#475569]">{t('rpSubtitle')}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 space-y-6"
      >
        {error && (
          <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="rp-title" className="block text-sm font-medium text-[#0F172A] mb-1.5">
            {t('rpFieldTitle')} <span className="text-[#B91C1C]">*</span>
          </label>
          <input
            id="rp-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Broken streetlight near Ward 4 primary school gate"
            className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
          />
          {fieldErrors.title && <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.title}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="rp-cat" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              {t('rpFieldCat')} <span className="text-[#B91C1C]">*</span>
            </label>
            <select
              id="rp-cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:border-[#159A91] focus:outline-none"
            >
              <option value="">{t('rpSelectCat')}</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            {fieldErrors.categoryId && (
              <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.categoryId}</p>
            )}
          </div>

          <div>
            <label htmlFor="rp-priority" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              {t('rpFieldPriority')}
            </label>
            <select
              id="rp-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as ComplaintPriority)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:border-[#159A91] focus:outline-none"
            >
              {COMPLAINT_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {priorityLabel(p)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="rp-desc" className="block text-sm font-medium text-[#0F172A] mb-1.5">
            {t('rpFieldDesc')} <span className="text-[#B91C1C]">*</span>
          </label>
          <textarea
            id="rp-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what happened, how long it has persisted, and any safety hazards."
            className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
          />
          {fieldErrors.description && (
            <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.description}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="rp-loc" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              {t('rpFieldLoc')} <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="rp-loc"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Ward 4, Jhamsikhel Main Road"
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
            />
            {fieldErrors.location && (
              <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.location}</p>
            )}
          </div>

          <div>
            <label htmlFor="rp-dt" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              {t('rpFieldDate')}
            </label>
            <input
              id="rp-dt"
              type="datetime-local"
              value={incidentAt}
              onChange={(e) => setIncidentAt(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
            />
          </div>
        </div>

        {/* Optional Leaflet OpenStreetMap Location Pin */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label className="text-sm font-medium text-[#0F172A]">
              {t('rpFieldMap')}
            </label>
            {latitude !== null && longitude !== null && (
              <div className="flex items-center gap-3 text-xs text-[#475569]">
                <span className="font-mono-data">
                  {latitude.toFixed(5)}, {longitude.toFixed(5)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setLatitude(null);
                    setLongitude(null);
                  }}
                  className="text-[#159A91] hover:underline cursor-pointer"
                >
                  {t('rpClearPin')}
                </button>
              </div>
            )}
          </div>
          <LocationMap
            latitude={latitude}
            longitude={longitude}
            interactive
            onSelect={(lat, lng) => {
              setLatitude(lat);
              setLongitude(lng);
            }}
            heightClass="h-64"
          />
        </div>

        {/* Validated Image Upload */}
        <div>
          <label className="block text-sm font-medium text-[#0F172A] mb-1.5">
            {t('rpFieldPhoto')}
          </label>
          {photoDataUrl ? (
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 border border-[#E2E8F0] rounded-xl bg-[#F5F7FA]">
              <img
                src={photoDataUrl}
                alt="Preview of uploaded complaint photograph"
                className="w-32 h-24 object-cover rounded-lg border border-[#CBD5E1]"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#0F172A] truncate">{photoName}</p>
                <p className="text-xs text-[#64748B]">Validated and ready to attach</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPhotoDataUrl(null);
                  setPhotoName(null);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#B91C1C] border border-[#FCA5A5] bg-white rounded-lg hover:bg-[#FEF2F2] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Remove
              </button>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-[#CBD5E1] hover:border-[#159A91] rounded-xl p-6 text-center cursor-pointer transition-colors">
              <Upload className="w-5 h-5 text-[#64748B]" aria-hidden="true" />
              <span className="text-sm font-medium text-[#173B57]">
                {t('rpUploadPrompt')}
              </span>
              <span className="text-xs text-[#64748B]">JPG, JPEG, PNG, or WEBP up to 4 MB</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          )}
          {fieldErrors.photoDataUrl && (
            <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.photoDataUrl}</p>
          )}
        </div>

        <label className="flex items-start gap-2.5 text-sm text-[#475569] cursor-pointer">
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
            className="mt-1 accent-[#173B57]"
          />
          <span>{t('rpPublicCheck')}</span>
        </label>

        <div className="pt-2 flex flex-wrap items-center justify-end gap-3 border-t border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2.5 text-sm font-medium text-[#334155] border border-[#CBD5E1] rounded-lg hover:bg-[#F5F7FA] cursor-pointer"
          >
            {t('rpCancel')}
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#173B57] hover:bg-[#102B40] rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? t('rpSubmitting') : t('rpSubmit')}
          </button>
        </div>
      </form>
    </div>
  );
}
