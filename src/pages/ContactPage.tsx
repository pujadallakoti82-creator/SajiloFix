import { useState, type FormEvent } from 'react';
import { Mail, Phone } from 'lucide-react';
import { ApiError, apiRequest } from '../lib/api';
import { useLanguage } from '../lib/i18n';

export function ContactPage() {
  const { t, lang } = useLanguage();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const localErrors: Record<string, string> = {};
    if (name.trim().length < 2) {
      localErrors.name = lang === 'ne' ? 'कृपया पूरा नाम लेख्नुहोस्।' : 'Please enter your full name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      localErrors.email = lang === 'ne' ? 'सही इमेल ठेगाना लेख्नुहोस्।' : 'Enter a valid email address.';
    }
    if (subject.trim().length < 3) {
      localErrors.subject = lang === 'ne' ? 'कृपया विषय लेख्नुहोस्।' : 'Please enter a subject.';
    }
    if (message.trim().length < 10) {
      localErrors.message =
        lang === 'ne' ? 'सन्देश कम्तीमा १० अक्षरको हुनुपर्छ।' : 'Message must be at least 10 characters.';
    }
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/contact', {
        method: 'POST',
        body: { name: name.trim(), email: email.trim(), subject: subject.trim(), message: message.trim() },
      });
      setSuccess(
        lang === 'ne'
          ? 'तपाईंको सन्देश पठाइएको छ। हाम्रो टोलीले छिट्टै सम्पर्क गर्नेछ।'
          : res.message,
      );
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError(lang === 'ne' ? 'सन्देश पठाउन सकिएन। पुनः प्रयास गर्नुहोस्।' : 'Could not send message. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="max-w-2xl mb-10">
        <p className="text-sm font-medium text-[#159A91] mb-2">{t('contactKicker')}</p>
        <h1 className="text-3xl font-bold text-[#173B57] tracking-tight">{t('contactTitle')}</h1>
        <p className="mt-2 text-[#475569]">{t('contactSubtitle')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-4 space-y-6 bg-white border border-[#E2E8F0] rounded-xl p-6">
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 text-[#159A91] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">{t('contactEmail')}</h2>
              <p className="mt-1 text-sm text-[#475569]">support@sajilofix.org</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="w-5 h-5 text-[#159A91] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">{t('contactPhone')}</h2>
              <p className="mt-1 text-sm font-mono-data text-[#475569]">+977-9700000820</p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 space-y-5"
        >
          {success && (
            <div className="rounded-lg border border-[#86EFAC] bg-[#F0FDF4] px-4 py-3 text-sm text-[#166534]">
              {success}
            </div>
          )}
          {error && (
            <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="c-name" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                {t('contactFormName')}
              </label>
              <input
                id="c-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
                placeholder={t('contactFormNamePh')}
              />
              {fieldErrors.name && <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.name}</p>}
            </div>

            <div>
              <label htmlFor="c-email" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                {t('contactFormEmail')}
              </label>
              <input
                id="c-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
                placeholder={t('contactFormEmailPh')}
              />
              {fieldErrors.email && <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.email}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="c-subject" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              {t('contactFormSubject')}
            </label>
            <input
              id="c-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
              placeholder={t('contactFormSubjectPh')}
            />
            {fieldErrors.subject && <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.subject}</p>}
          </div>

          <div>
            <label htmlFor="c-message" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              {t('contactFormMessage')}
            </label>
            <textarea
              id="c-message"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:border-[#159A91] focus:outline-none"
              placeholder={t('contactFormMessagePh')}
            />
            {fieldErrors.message && <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.message}</p>}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#173B57] hover:bg-[#102B40] rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting ? t('contactSending') : t('contactSend')}
          </button>
        </form>
      </div>
    </div>
  );
}
