import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Inbox,
  Mail,
  MessageCircle,
  PhoneCall,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { submitInquiry } from '../services/inquiryService';
import type {
  ConsultancyTrack,
  InquiryFormErrors,
  InquiryFormValues,
  SiteConfig,
  SubmittedInquiry,
} from '../types';
import {
  buildInquiryMailtoHref,
  buildWhatsAppHref,
  validateInquiryForm,
} from '../utils/validation';
import { EditableText } from './EditablePrimitives';

interface ConsultancyContactSectionProps {
  contact: SiteConfig['contact'];
  whatsappNumber?: string;
  isAdmin?: boolean;
  editMode?: boolean;
  onUpdateContact?: (patch: Partial<SiteConfig['contact']>) => void;
  onOpenOwnerInbox?: () => void;
  onOpenPortalRequest?: () => void;
  preselectedTrack?: ConsultancyTrack;
  sectionId?: string;
}

const TRACK_OPTIONS: ConsultancyTrack[] = [
  'Research Collaboration',
  'University Admissions',
  'Mentorship',
];

export function ConsultancyContactSection({
  contact,
  whatsappNumber = '',
  isAdmin = false,
  editMode = false,
  onUpdateContact,
  onOpenOwnerInbox,
  onOpenPortalRequest,
  preselectedTrack = 'University Admissions',
  sectionId = 'contact-section',
}: ConsultancyContactSectionProps) {
  const [formValues, setFormValues] = useState<InquiryFormValues>({
    name: '',
    email: '',
    track: preselectedTrack,
    message: '',
  });
  const [errors, setErrors] = useState<InquiryFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedInquiry | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPayload, setCopiedPayload] = useState(false);

  useEffect(() => {
    setFormValues((prev) => ({ ...prev, track: preselectedTrack }));
  }, [preselectedTrack]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateInquiryForm(formValues);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const result = await submitInquiry(formValues, contact.email);
      setSubmitted({
        ...formValues,
        name: formValues.name.trim(),
        email: formValues.email.trim(),
        message: formValues.message.trim(),
        id: result.id,
        submittedAt: result.submittedAt,
        savedToDatabase: result.savedToDatabase,
        emailDelivered: result.emailDelivered,
        emailActivationPending: result.emailActivationPending,
      });
    } catch {
      setSubmitError(
        'Could not save your inquiry to the online inbox right now. Please use the direct email button below so your message reaches us immediately.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmitted(null);
    setErrors({});
    setSubmitError(null);
    setFormValues({
      name: '',
      email: '',
      track: preselectedTrack,
      message: '',
    });
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      setCopiedEmail(true);
    }
  };

  const handleCopyInquiryText = async () => {
    if (!submitted) {
      return;
    }
    const text = [
      `To: ${contact.email}`,
      `Track: ${submitted.track}`,
      `Name: ${submitted.name}`,
      `Email: ${submitted.email}`,
      `Reference: ${submitted.id}`,
      '',
      submitted.message,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedPayload(true);
      setTimeout(() => setCopiedPayload(false), 2000);
    } catch {
      setCopiedPayload(true);
    }
  };

  const fallbackMailto = buildInquiryMailtoHref(contact.email, formValues);
  const submittedMailto = submitted
    ? buildInquiryMailtoHref(contact.email, submitted, submitted.id)
    : '#';
  const whatsappHref = whatsappNumber
    ? buildWhatsAppHref(
        whatsappNumber,
        'Hello Sufyan Khan, I would like to inquire about Sufyan Nova Enterprises.',
      )
    : null;

  return (
    <section
      id={sectionId}
      aria-labelledby="consultancy-contact-heading"
      className="border-t border-[#E5E2DC] py-16 dark:border-slate-800"
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <p className="font-mono text-xs font-medium tracking-wider text-[#475569] dark:text-slate-400">
            {onUpdateContact ? (
              <EditableText
                value={contact.kicker}
                onChange={(val) => onUpdateContact({ kicker: val })}
                editMode={editMode}
                ariaLabel="Contact kicker"
              />
            ) : (
              contact.kicker
            )}
          </p>
          <h2
            id="consultancy-contact-heading"
            className="mt-2 font-editorial text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl dark:text-[#F8FAFC]"
          >
            {onUpdateContact ? (
              <EditableText
                value={contact.title}
                onChange={(val) => onUpdateContact({ title: val })}
                editMode={editMode}
                ariaLabel="Contact heading"
              />
            ) : (
              contact.title
            )}
          </h2>
          <p className="mt-3 text-sm leading-[1.65] text-[#475569] sm:text-[15px] dark:text-slate-300">
            {onUpdateContact ? (
              <EditableText
                value={contact.subtitle}
                onChange={(val) => onUpdateContact({ subtitle: val })}
                editMode={editMode}
                multiline
                ariaLabel="Contact subtitle"
              />
            ) : (
              contact.subtitle
            )}
          </p>

          <div className="mt-8 space-y-4 border-t border-[#E5E2DC] pt-6 dark:border-slate-800">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                Direct Email
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <a
                  href={`mailto:${contact.email}`}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A] hover:text-[var(--accent-primary)] dark:text-slate-100"
                >
                  <Mail
                    className="h-4 w-4 text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                  <span>{contact.email}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  aria-label="Copy email address"
                  className="inline-flex items-center gap-1 rounded-md border border-[#E5E2DC] bg-white px-2.5 py-1 text-xs font-medium text-[#475569] hover:bg-[#F8F7F4] dark:border-slate-700 dark:bg-[#111C2D] dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {copiedEmail ? (
                    <>
                      <Check
                        className="h-3 w-3 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-[#E5E2DC] pt-4 dark:border-slate-800">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                  Response Window
                </div>
                <p className="mt-1 text-sm font-medium text-[#0F172A] dark:text-slate-100">
                  {contact.responseWindow}
                </p>
              </div>
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                  Mentorship Equity
                </div>
                <p className="mt-1 text-sm font-semibold text-[var(--accent-secondary)]">
                  {contact.equityNote}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 border-t border-[#E5E2DC] pt-4 text-xs font-medium text-[#475569] dark:border-slate-800 dark:text-slate-400">
              {onOpenPortalRequest && (
                <button
                  type="button"
                  onClick={onOpenPortalRequest}
                  className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Book 1-on-1 WhatsApp / Call</span>
                </button>
              )}
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Direct WhatsApp</span>
                </a>
              )}
              <a
                href={`mailto:${contact.email}?subject=Scholarship%20Mentorship%20Application`}
                className="inline-flex items-center gap-1 hover:text-[#0F172A] dark:hover:text-white"
              >
                <span>Scholar Fee-Waiver Request</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              {isAdmin && onOpenOwnerInbox && (
                <button
                  type="button"
                  onClick={onOpenOwnerInbox}
                  className="inline-flex items-center gap-1 text-[var(--accent-primary)] hover:underline"
                >
                  <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Founder Inbox</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-[0_2px_16px_-4px_rgba(15,23,42,0.06)] sm:p-8 dark:border-slate-800 dark:bg-[#111C2D]">
            {submitted ? (
              <div data-testid="inquiry-confirmation" className="py-4">
                <div className="flex items-center gap-2.5 text-[var(--accent-primary)]">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider">
                    Inquiry Saved · {submitted.id}
                  </span>
                </div>

                <h3 className="mt-3 font-editorial text-2xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Thank you, {submitted.name}.
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
                  {submitted.emailDelivered ? (
                    <>
                      Your{' '}
                      <strong className="font-semibold text-[#0F172A] dark:text-white">
                        {submitted.track}
                      </strong>{' '}
                      inquiry has been emailed to{' '}
                      <span className="font-mono text-xs">{contact.email}</span>{' '}
                      and saved in the Founder Inbox. We will follow up at{' '}
                      <span className="font-mono text-xs">
                        {submitted.email}
                      </span>{' '}
                      within 24–48 hours.
                    </>
                  ) : submitted.emailActivationPending ? (
                    <>
                      Your{' '}
                      <strong className="font-semibold text-[#0F172A] dark:text-white">
                        {submitted.track}
                      </strong>{' '}
                      inquiry is saved in the{' '}
                      <strong className="font-semibold text-[#0F172A] dark:text-white">
                        Founder Inquiry Inbox
                      </strong>
                      . A one-time email activation link was just sent to{' '}
                      <span className="font-mono text-xs">{contact.email}</span>{' '}
                      (check Inbox &amp; Spam to activate instant email
                      forwarding), or send directly via your email app below.
                    </>
                  ) : (
                    <>
                      Your{' '}
                      <strong className="font-semibold text-[#0F172A] dark:text-white">
                        {submitted.track}
                      </strong>{' '}
                      inquiry has been saved in the{' '}
                      <strong className="font-semibold text-[#0F172A] dark:text-white">
                        Founder Inquiry Inbox
                      </strong>{' '}
                      for review. You can also send a direct email copy below
                      via your email app.
                    </>
                  )}
                </p>

                <div className="mt-6 border-t border-[#E5E2DC] pt-4 text-xs text-[#64748B] dark:border-slate-800 dark:text-slate-400">
                  <div className="font-mono">
                    Submitted on {submitted.submittedAt}
                  </div>
                  <p className="mt-2 italic text-[#334155] dark:text-slate-300">
                    &ldquo;{submitted.message}&rdquo;
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href={submittedMailto}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)]"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Send Copy via Email App</span>
                  </a>

                  {isAdmin && onOpenOwnerInbox && (
                    <button
                      type="button"
                      onClick={onOpenOwnerInbox}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-4 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                    >
                      <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Open Founder Inbox</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleCopyInquiryText}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-4 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    {copiedPayload ? (
                      <>
                        <Check
                          className="h-3.5 w-3.5 text-emerald-600"
                          aria-hidden="true"
                        />
                        <span>Copied Message</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy Message</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center justify-center rounded-lg border border-[#E5E2DC] px-4 py-2 text-xs font-semibold text-[#475569] transition-colors hover:bg-gray-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Send Another Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {submitError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200"
                  >
                    <p>{submitError}</p>
                    <a
                      href={fallbackMailto}
                      className="mt-2 inline-flex items-center gap-1.5 font-semibold underline"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Open pre-filled email to {contact.email}</span>
                    </a>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="inquiry-name"
                      className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                    >
                      Name
                    </label>
                    <input
                      id="inquiry-name"
                      name="name"
                      type="text"
                      value={formValues.name}
                      onChange={(e) => {
                        setFormValues({ ...formValues, name: e.target.value });
                        if (errors.name) {
                          setErrors({ ...errors, name: undefined });
                        }
                      }}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={
                        errors.name ? 'inquiry-name-error' : undefined
                      }
                      placeholder="Amina Tariq"
                      className="mt-1.5 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[var(--accent-primary)] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B111E] dark:text-white dark:focus:bg-slate-900"
                    />
                    {errors.name && (
                      <p
                        id="inquiry-name-error"
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400"
                      >
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-email"
                      className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                    >
                      Email
                    </label>
                    <input
                      id="inquiry-email"
                      name="email"
                      type="email"
                      value={formValues.email}
                      onChange={(e) => {
                        setFormValues({ ...formValues, email: e.target.value });
                        if (errors.email) {
                          setErrors({ ...errors, email: undefined });
                        }
                      }}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={
                        errors.email ? 'inquiry-email-error' : undefined
                      }
                      placeholder="amina@university.edu"
                      className="mt-1.5 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[var(--accent-primary)] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B111E] dark:text-white dark:focus:bg-slate-900"
                    />
                    {errors.email && (
                      <p
                        id="inquiry-email-error"
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400"
                      >
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="inquiry-track"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    Track
                  </label>
                  <select
                    id="inquiry-track"
                    name="track"
                    value={formValues.track}
                    onChange={(e) =>
                      setFormValues({
                        ...formValues,
                        track: e.target.value as ConsultancyTrack,
                      })
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[var(--accent-primary)] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B111E] dark:text-white dark:focus:bg-slate-900"
                  >
                    {TRACK_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="inquiry-message"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    Message
                  </label>
                  <textarea
                    id="inquiry-message"
                    name="message"
                    rows={4}
                    value={formValues.message}
                    onChange={(e) => {
                      setFormValues({ ...formValues, message: e.target.value });
                      if (errors.message) {
                        setErrors({ ...errors, message: undefined });
                      }
                    }}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={
                      errors.message ? 'inquiry-message-error' : undefined
                    }
                    placeholder="Briefly describe your academic background, research question, or admissions timeline..."
                    className="mt-1.5 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[var(--accent-primary)] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0B111E] dark:text-white dark:focus:bg-slate-900"
                  />
                  {errors.message && (
                    <p
                      id="inquiry-message-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400"
                    >
                      {errors.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    All student inquiries are treated confidentially.
                  </p>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] whitespace-nowrap shrink-0"
                  >
                    {isSubmitting ? 'Submitting...' : 'Submit Inquiry'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
