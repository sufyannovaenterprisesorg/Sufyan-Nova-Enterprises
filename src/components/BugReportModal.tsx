import { Bug, CheckCircle2, ImagePlus, X } from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { submitBugReport } from '../services/marketplaceService';
import type { BugCategory } from '../types';
import { validateBugReportForm } from '../utils/commerce';

interface BugReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  userUid: string | null;
  userName: string;
  userEmail: string;
  recipientEmail: string;
  onSubmittedToast: (message: string) => void;
}

const CATEGORIES: BugCategory[] = [
  'UI/Visual',
  'Course/Exam',
  'Payment/Cart',
  'Account/Login',
  'Other',
];

async function compressImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const maxWidth = 1000;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas compression unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.72);
        resolve(compressed);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function BugReportModal({
  isOpen,
  onClose,
  userUid,
  userName,
  userEmail,
  recipientEmail,
  onSubmittedToast,
}: BugReportModalProps) {
  const [pageUrl, setPageUrl] = useState('/');
  const [category, setCategory] = useState<BugCategory>('UI/Visual');
  const [reporterName, setReporterName] = useState(userName || '');
  const [reporterEmail, setReporterEmail] = useState(userEmail || '');
  const [description, setDescription] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successId, setSuccessId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && typeof window !== 'undefined') {
      setPageUrl(window.location.pathname + window.location.search);
      setReporterName(userName || '');
      setReporterEmail(userEmail || '');
      setError(null);
      setSuccessId(null);
    }
  }, [isOpen, userName, userEmail]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }
    try {
      const compressed = await compressImageFileToDataUrl(file);
      if (compressed.length > 255000) {
        setError('Screenshot was too large even after compression. Choose a smaller image.');
        return;
      }
      setError(null);
      setScreenshotDataUrl(compressed);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to process screenshot.',
      );
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const check = validateBugReportForm({
      pageUrl,
      category,
      description,
      screenshotDataUrl,
    });
    if (!check.isValid) {
      setError(check.error || 'Please verify all bug report fields.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await submitBugReport(
        {
          reporterUid: userUid || 'guest',
          reporterName: reporterName.trim() || 'Platform Visitor',
          reporterEmail: reporterEmail.trim(),
          pageUrl,
          category,
          description,
          screenshotDataUrl,
        },
        recipientEmail,
      );
      setSuccessId(res.report.id);
      setDescription('');
      setScreenshotDataUrl('');
      onSubmittedToast(`Bug report ${res.report.id} sent to Sufyan Nova Admin.`);
    } catch {
      setError('Could not save your bug report right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Report a bug"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0F172A]/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-2xl sm:p-7 dark:border-slate-800 dark:bg-[#111C2D]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-secondary)]">
              <Bug className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Issue &amp; Feedback Tracker</span>
            </div>
            <h2 className="mt-1 font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
              Report a Bug
            </h2>
            <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
              Automatically logs the current page URL and sends directly to Sufyan Khan’s Admin Bug Tracker.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bug report modal"
            className="rounded-lg border border-[#E5E2DC] p-1.5 text-[#64748B] hover:bg-[#F8F7F4] dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {successId ? (
          <div className="mt-6 rounded-xl border border-emerald-300 bg-emerald-50 p-5 text-sm text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <div className="font-semibold">
                  Report {successId} Received — Thank You
                </div>
                <p className="mt-1 text-xs opacity-90">
                  Our engineering team and Founder Admin have received your diagnostic log.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="bug-url"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                >
                  Page URL (Auto-detected)
                </label>
                <input
                  id="bug-url"
                  type="text"
                  value={pageUrl}
                  onChange={(e) => setPageUrl(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 font-mono text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="bug-category"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                >
                  Category
                </label>
                <select
                  id="bug-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BugCategory)}
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {!userUid && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="bug-name"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    Your Name (Optional)
                  </label>
                  <input
                    id="bug-name"
                    type="text"
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    placeholder="Visitor"
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="bug-email"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    Email for Updates (Optional)
                  </label>
                  <input
                    id="bug-email"
                    type="email"
                    value={reporterEmail}
                    onChange={(e) => setReporterEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="bug-description"
                className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
              >
                What happened? *
              </label>
              <textarea
                id="bug-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the steps, expected result, and what actually occurred..."
                className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="bug-screenshot"
                className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
              >
                Attach Screenshot (Optional, auto-compressed)
              </label>
              <div className="mt-1.5 flex items-center gap-3">
                <label
                  htmlFor="bug-screenshot"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>{screenshotDataUrl ? 'Replace Image' : 'Upload Image'}</span>
                </label>
                <input
                  id="bug-screenshot"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => void handleFileChange(e)}
                  className="hidden"
                />
                {screenshotDataUrl && (
                  <button
                    type="button"
                    onClick={() => setScreenshotDataUrl('')}
                    className="text-xs font-medium text-red-600 hover:underline"
                  >
                    Remove attachment
                  </button>
                )}
              </div>
              {screenshotDataUrl && (
                <img
                  src={screenshotDataUrl}
                  alt="Bug screenshot preview"
                  className="mt-2.5 max-h-36 rounded-lg border border-[#E5E2DC] object-contain dark:border-slate-700"
                />
              )}
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
              >
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#E5E2DC] px-4 py-2 text-xs font-medium text-[#475569] dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="cta-tactile rounded-lg bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit Bug Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
