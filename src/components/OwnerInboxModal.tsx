import {
  Check,
  Inbox,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { auth, isAuthorizedFounderEmail } from '../firebase';
import {
  deleteFounderInquiry,
  fetchFounderInquiries,
  updateFounderInquiryStatus,
  type InquiryStatus,
  type StoredInquiry,
} from '../services/inquiryService';

interface OwnerInboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipientEmail: string;
}

export function OwnerInboxModal({
  isOpen,
  onClose,
  recipientEmail,
}: OwnerInboxModalProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [inquiries, setInquiries] = useState<StoredInquiry[]>([]);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | InquiryStatus>('all');
  const [emailForwardingConfigured, setEmailForwardingConfigured] = useState<
    boolean | null
  >(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const isAuthorized = Boolean(
    user && user.emailVerified && isAuthorizedFounderEmail(user.email),
  );

  const loadInquiries = useCallback(async () => {
    if (!isAuthorized) {
      return;
    }
    setLoading(true);
    setAuthError(null);
    try {
      const items = await fetchFounderInquiries();
      setInquiries(items);
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? 'Could not load inquiries from database.'
          : 'Failed to load inquiries.',
      );
    } finally {
      setLoading(false);
    }
  }, [isAuthorized]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !authReady) {
      return;
    }

    if (isAuthorized) {
      void loadInquiries();
      fetch('/api/inquiries/delivery-status')
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { emailConfigured?: boolean } | null) => {
          if (data && typeof data.emailConfigured === 'boolean') {
            setEmailForwardingConfigured(data.emailConfigured);
          }
        })
        .catch(() => {});
    }
  }, [isOpen, authReady, isAuthorized, loadInquiries]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        setAuthError(
          'Your browser blocked the Google sign-in popup. Please allow popups for this site or open the app in a new tab.',
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup was closed before completing.');
      } else {
        setAuthError(
          error instanceof Error
            ? error.message
            : 'Google sign-in was cancelled or failed.',
        );
      }
    }
  };

  const handleSignOut = async () => {
    setInquiries([]);
    await signOut(auth);
  };

  const handleStatusChange = async (id: string, nextStatus: InquiryStatus) => {
    setInquiries((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: nextStatus } : item,
      ),
    );
    try {
      await updateFounderInquiryStatus(id, nextStatus);
    } catch {
      void loadInquiries();
    }
  };

  const handleDelete = async (id: string) => {
    setInquiries((prev) => prev.filter((item) => item.id !== id));
    try {
      await deleteFounderInquiry(id);
    } catch {
      void loadInquiries();
    }
  };

  const handleCopyEmail = async (id: string, email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const filteredInquiries = useMemo(() => {
    if (statusFilter === 'all') {
      return inquiries;
    }
    return inquiries.filter((item) => item.status === statusFilter);
  }, [inquiries, statusFilter]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-inbox-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/65 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E5E2DC] bg-[#F8F7F4] shadow-2xl dark:border-slate-700 dark:bg-[#0B111E]"
      >
        <div className="flex items-center justify-between border-b border-[#E5E2DC] bg-white px-6 py-4 dark:border-slate-800 dark:bg-[#111C2D]">
          <div className="flex items-center gap-2.5">
            <Inbox
              className="h-5 w-5 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <div>
              <h2
                id="owner-inbox-title"
                className="font-editorial text-lg font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
              >
                Founder Inquiry Inbox
              </h2>
              <p className="font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                Direct messages submitted via {recipientEmail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] px-2.5 py-1.5 text-xs font-medium text-[#475569] hover:bg-gray-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close founder inbox"
              className="rounded-lg p-1.5 text-[#64748B] hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {!authReady ? (
            <div className="py-12 text-center text-sm text-[#64748B] dark:text-slate-400">
              Checking founder authentication...
            </div>
          ) : !user ? (
            <div className="mx-auto max-w-md rounded-xl border border-[#E5E2DC] bg-white p-6 text-center shadow-xs dark:border-slate-800 dark:bg-[#111C2D]">
              <h3 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Sign in to View Submitted Inquiries
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
                Student and research messages are stored privately. Sign in with
                your verified founder Google account to read, reply to, or
                manage inquiries.
              </p>

              {authError && (
                <p className="mt-3 text-xs font-medium text-red-600 dark:text-red-400">
                  {authError}
                </p>
              )}

              <button
                type="button"
                onClick={handleSignIn}
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)]"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Sign in with Google</span>
              </button>
            </div>
          ) : !isAuthorized ? (
            <div className="mx-auto max-w-md rounded-xl border border-[#E5E2DC] bg-white p-6 text-center dark:border-slate-800 dark:bg-[#111C2D]">
              <h3 className="font-editorial text-lg font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Founder Access Required
              </h3>
              <p className="mt-2 text-sm text-[#475569] dark:text-slate-300">
                Signed in as{' '}
                <span className="font-mono text-xs">{user.email}</span>. Access
                to submitted inquiries is restricted to the founder account.
              </p>
              <button
                type="button"
                onClick={handleSignOut}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8F7F4] dark:border-slate-700 dark:text-slate-100"
              >
                Switch Account
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {emailForwardingConfigured === false && (
                <div className="rounded-xl border border-amber-300/70 bg-amber-50/80 px-4 py-3 text-xs leading-relaxed text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">
                  <strong>Email alerts setup:</strong> Every inquiry is stored
                  below. Check{' '}
                  <span className="font-mono">{recipientEmail}</span> (Inbox &amp;
                  Spam) for a one-time FormSubmit activation email after a test
                  submission, or add{' '}
                  <span className="font-mono">RESEND_API_KEY</span> /{' '}
                  <span className="font-mono">SMTP_USER</span> +{' '}
                  <span className="font-mono">SMTP_PASS</span> in AI Studio
                  Secrets for direct server delivery.
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E5E2DC] bg-white p-1 dark:border-slate-800 dark:bg-[#111C2D]">
                  {(['all', 'new', 'reviewed', 'replied'] as const).map(
                    (status) => {
                      const active = statusFilter === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setStatusFilter(status)}
                          className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                            active
                              ? 'bg-[var(--accent-primary)] text-white'
                              : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white'
                          }`}
                        >
                          {status}
                        </button>
                      );
                    },
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void loadInquiries()}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-gray-50 disabled:opacity-50 dark:border-slate-800 dark:bg-[#111C2D] dark:text-slate-100"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>Refresh</span>
                </button>
              </div>

              {authError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">
                  {authError}
                </p>
              )}

              {loading && inquiries.length === 0 ? (
                <div className="rounded-xl border border-[#E5E2DC] bg-white p-10 text-center text-sm text-[#64748B] dark:border-slate-800 dark:bg-[#111C2D] dark:text-slate-400">
                  Loading inquiries...
                </div>
              ) : filteredInquiries.length === 0 ? (
                <div className="rounded-xl border border-[#E5E2DC] bg-white p-10 text-center dark:border-slate-800 dark:bg-[#111C2D]">
                  <p className="text-sm font-medium text-[#0F172A] dark:text-slate-100">
                    No inquiries in this view yet.
                  </p>
                  <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                    Submissions from the contact form appear here immediately.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredInquiries.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-xl border border-[#E5E2DC] bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111C2D]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                            <span className="font-semibold text-[var(--accent-primary)]">
                              {item.track}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#64748B] dark:text-slate-400">
                              {item.submittedAt}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#64748B] dark:text-slate-400">
                              {item.id}
                            </span>
                          </div>
                          <h3 className="mt-1.5 font-editorial text-lg font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                            {item.name}
                          </h3>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-[#475569] dark:text-slate-300">
                            <span className="font-mono">{item.email}</span>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyEmail(item.id, item.email)
                              }
                              className="inline-flex items-center gap-1 rounded border border-[#E5E2DC] px-1.5 py-0.5 text-[11px] hover:bg-[#F8F7F4] dark:border-slate-700"
                            >
                              {copiedId === item.id ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-600" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <span>Copy</span>
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Status for ${item.name}`}
                            value={item.status}
                            onChange={(e) =>
                              void handleStatusChange(
                                item.id,
                                e.target.value as InquiryStatus,
                              )
                            }
                            className="rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-2.5 py-1 text-xs font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          >
                            <option value="new">New</option>
                            <option value="reviewed">Reviewed</option>
                            <option value="replied">Replied</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => void handleDelete(item.id)}
                            aria-label={`Delete inquiry from ${item.name}`}
                            className="rounded-lg border border-[#E5E2DC] p-1.5 text-[#64748B] hover:border-red-300 hover:text-red-600 dark:border-slate-700 dark:text-slate-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <p className="mt-3 whitespace-pre-wrap border-t border-[#E5E2DC] pt-3 text-sm leading-relaxed text-[#334155] dark:border-slate-800 dark:text-slate-300">
                        {item.message}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
                        <a
                          href={`mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(`Re: ${item.track} — Sufyan Nova Enterprises`)}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)]"
                        >
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Reply via Email</span>
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
