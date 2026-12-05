import { sendEmailVerification, type User } from 'firebase/auth';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Lock,
  LogOut,
  MailCheck,
  MessageCircle,
  Package,
  PhoneCall,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  cancelCustomerOfferRequest,
  cancelCustomerOrder,
  createOfferRequest,
  createOrder,
  fetchCustomerMockAttempts,
  fetchCustomerOfferRequests,
  fetchCustomerOrders,
  generateAiMockExam,
  gradeAndSaveMockExam,
  toggleEnrollmentLessonCompleted,
  upsertCustomerProfile,
} from '../services/marketplaceService';
import type {
  CartItem,
  CourseItem,
  CustomerProfile,
  EnrollmentRecord,
  MockExamAttempt,
  MockExamQuestion,
  OfferItem,
  OfferRequestRecord,
  OfferRequestTopic,
  OfferRequestType,
  OrderRecord,
  PageId,
  PaymentMethod,
  SiteConfig,
} from '../types';
import {
  computeLessonProgress,
  isEnrollmentAccessible,
  summarizeMockScoreTrend,
} from '../utils/commerce';
import {
  buildWhatsAppHref,
  validateOfferRequestForm,
  validateOrderCheckout,
} from '../utils/validation';
import { AuthPanel, type LoginPayload, type SignupPayload } from './AuthPageModal';
import { OffersCatalogView } from './OffersCatalogView';

export type DashboardTab = 'vault' | 'exams' | 'request' | 'orders' | 'profile';

interface StudentDashboardPageProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  profile: CustomerProfile | null;
  onReloadProfile: () => Promise<void>;
  onEmailLogin: (payload: LoginPayload) => Promise<void>;
  onEmailSignup: (payload: SignupPayload) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  courses: CourseItem[];
  offers: OfferItem[];
  enrollments: EnrollmentRecord[];
  onEnrollmentsChanged: () => Promise<void>;
  onAddToCart: (item: CartItem) => void;
  siteConfig: SiteConfig;
  initialOfferToBuy: OfferItem | null;
  onClearInitialOffer: () => void;
  initialRequestType?: OfferRequestType;
  initialTab?: DashboardTab;
  onOpenAiAdvisor: (starterQuestion?: string) => void;
  onNavigate: (page: PageId) => void;
  onNotifyToast: (message: string, kind?: 'success' | 'info') => void;
}

const EDUCATION_LEVELS = [
  'High School / FSc / A-Levels',
  'Undergraduate Student',
  'Graduate / Master’s Applicant',
  'Gap Year / Independent Scholar',
];

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function StudentDashboardPage({
  user,
  authReady,
  isAdmin,
  authError,
  profile,
  onReloadProfile,
  onEmailLogin,
  onEmailSignup,
  onGoogleSignIn,
  onSignOut,
  courses,
  offers,
  enrollments,
  onEnrollmentsChanged,
  onAddToCart,
  siteConfig,
  initialOfferToBuy,
  onClearInitialOffer,
  initialRequestType = '1-on-1 WhatsApp Session',
  initialTab = 'vault',
  onOpenAiAdvisor,
  onNavigate,
  onNotifyToast,
}: StudentDashboardPageProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>(initialTab);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [requests, setRequests] = useState<OfferRequestRecord[]>([]);
  const [mockAttempts, setMockAttempts] = useState<MockExamAttempt[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [resendingVerify, setResendingVerify] = useState(false);

  // Study Vault states
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [resourceFilter, setResourceFilter] = useState('');
  const [activeResourceId, setActiveResourceId] = useState<string | null>(null);
  const [togglingLessonKey, setTogglingLessonKey] = useState<string | null>(null);

  // AI Mock Exam Engine states
  const [examCourseId, setExamCourseId] = useState<string>('');
  const [examFocusArea, setExamFocusArea] = useState('');
  const [generatingExam, setGeneratingExam] = useState(false);
  const [examError, setExamError] = useState<string | null>(null);
  const [activeExamSession, setActiveExamSession] = useState<{
    course: CourseItem;
    instructions: string;
    questions: MockExamQuestion[];
    answers: string[];
    remainingSeconds: number;
    startedAtMs: number;
  } | null>(null);
  const [gradingExam, setGradingExam] = useState(false);
  const [latestGradedAttempt, setLatestGradedAttempt] =
    useState<MockExamAttempt | null>(null);
  const [expandedAttemptId, setExpandedAttemptId] = useState<string | null>(null);

  // Offer Checkout Modal State
  const [offersModalOpen, setOffersModalOpen] = useState(false);
  const [checkoutOffer, setCheckoutOffer] = useState<OfferItem | null>(
    initialOfferToBuy,
  );
  const [checkoutName, setCheckoutName] = useState('');
  const [checkoutWhatsapp, setCheckoutWhatsapp] = useState('');
  const [checkoutPayment, setCheckoutPayment] =
    useState<PaymentMethod>('Card / Payment Link');
  const [checkoutSchedule, setCheckoutSchedule] = useState('');
  const [checkoutNotes, setCheckoutNotes] = useState('');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // 1-on-1 Request State
  const [reqType, setReqType] = useState<OfferRequestType>(initialRequestType);
  const [reqTopic, setReqTopic] =
    useState<OfferRequestTopic>('University Admissions');
  const [reqName, setReqName] = useState('');
  const [reqWhatsapp, setReqWhatsapp] = useState('');
  const [reqDate, setReqDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().slice(0, 10);
  });
  const [reqTime, setReqTime] = useState('18:00');
  const [reqTimezone, setReqTimezone] = useState('PKT (UTC+5)');
  const [reqBudget, setReqBudget] = useState('');
  const [reqDetails, setReqDetails] = useState('');
  const [reqErrors, setReqErrors] = useState<Record<string, string>>({});
  const [submittingRequest, setSubmittingRequest] = useState(false);

  // Profile Edit State
  const [profName, setProfName] = useState('');
  const [profCountryCity, setProfCountryCity] = useState('');
  const [profEduLevel, setProfEduLevel] = useState(EDUCATION_LEVELS[0]);
  const [profGoal, setProfGoal] = useState('');
  const [profWhatsapp, setProfWhatsapp] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setReqType(initialRequestType);
  }, [initialRequestType]);

  useEffect(() => {
    if (initialOfferToBuy) {
      setCheckoutOffer(initialOfferToBuy);
      setCheckoutPayment(
        initialOfferToBuy.priceUsd === 0
          ? 'Scholarship Fee Waiver'
          : 'Card / Payment Link',
      );
    }
  }, [initialOfferToBuy]);

  const loadDashboardRecords = useCallback(async () => {
    if (!user) {
      return;
    }
    setLoadingData(true);
    setDataError(null);
    try {
      const [ordList, reqList, attemptList] = await Promise.all([
        fetchCustomerOrders(user.uid),
        fetchCustomerOfferRequests(user.uid),
        fetchCustomerMockAttempts(user.uid),
      ]);
      setOrders(ordList);
      setRequests(reqList);
      setMockAttempts(attemptList);
    } catch {
      setDataError('Could not load some dashboard records. Try refreshing.');
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady && user) {
      void loadDashboardRecords();
    } else {
      setOrders([]);
      setRequests([]);
      setMockAttempts([]);
    }
  }, [authReady, user, loadDashboardRecords]);

  // Sync profile fields cleanly
  useEffect(() => {
    const resolvedName = profile?.name || user?.displayName || '';
    const resolvedWa = profile?.whatsapp || '';
    setProfName(resolvedName);
    setProfCountryCity(profile?.countryCity || '');
    setProfEduLevel(
      profile?.educationLevel || profile?.academicLevel || EDUCATION_LEVELS[0],
    );
    setProfGoal(profile?.targetGoal || '');
    setProfWhatsapp(resolvedWa);

    setCheckoutName(resolvedName);
    setCheckoutWhatsapp(resolvedWa);
    setReqName(resolvedName);
    setReqWhatsapp(resolvedWa);
  }, [profile, user]);

  // Enrolled course resolution
  const activeEnrolledCourses = useMemo(() => {
    const map = new Map<
      string,
      { enrollment: EnrollmentRecord; course: CourseItem }
    >();
    for (const enr of enrollments) {
      const access = isEnrollmentAccessible(enr, profile);
      if (!access.allowed) {
        continue;
      }
      const course = courses.find((c) => c.id === enr.courseId);
      if (course && !map.has(course.id)) {
        map.set(course.id, { enrollment: enr, course });
      }
    }
    return Array.from(map.values());
  }, [enrollments, courses, profile]);

  useEffect(() => {
    if (activeEnrolledCourses.length > 0) {
      if (
        !selectedCourseId ||
        !activeEnrolledCourses.some((e) => e.course.id === selectedCourseId)
      ) {
        setSelectedCourseId(activeEnrolledCourses[0].course.id);
      }
      if (
        !examCourseId ||
        !activeEnrolledCourses.some((e) => e.course.id === examCourseId)
      ) {
        setExamCourseId(activeEnrolledCourses[0].course.id);
      }
    }
  }, [activeEnrolledCourses, selectedCourseId, examCourseId]);

  // Countdown timer for active mock exam
  useEffect(() => {
    if (!activeExamSession || gradingExam) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveExamSession((prev) => {
        if (!prev) {
          return null;
        }
        return {
          ...prev,
          remainingSeconds: Math.max(0, prev.remainingSeconds - 1),
        };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeExamSession, gradingExam]);

  const currentVaultSelection = useMemo(
    () =>
      activeEnrolledCourses.find((item) => item.course.id === selectedCourseId) ||
      activeEnrolledCourses[0] ||
      null,
    [activeEnrolledCourses, selectedCourseId],
  );

  const mockTrend = useMemo(
    () => summarizeMockScoreTrend(mockAttempts),
    [mockAttempts],
  );

  const handleResendVerification = async () => {
    if (!user) {
      return;
    }
    setResendingVerify(true);
    try {
      await sendEmailVerification(user);
      onNotifyToast(
        `Verification link sent to ${user.email}. Check your inbox.`,
      );
    } catch {
      onNotifyToast('Please wait a minute before requesting another link.', 'info');
    } finally {
      setResendingVerify(false);
    }
  };

  const handleToggleLesson = async (
    enrollment: EnrollmentRecord,
    lessonKey: string,
  ) => {
    setTogglingLessonKey(lessonKey);
    try {
      const exists = enrollment.completedLessons.includes(lessonKey);
      const nextCompleted = exists
        ? enrollment.completedLessons.filter((l) => l !== lessonKey)
        : [...enrollment.completedLessons, lessonKey];
      await toggleEnrollmentLessonCompleted(enrollment.id, nextCompleted);
      await onEnrollmentsChanged();
    } catch {
      onNotifyToast('Could not update lesson completion right now.', 'info');
    } finally {
      setTogglingLessonKey(null);
    }
  };

  const handleDownloadResource = (title: string, markdown: string) => {
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug || 'study-guide'}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onNotifyToast(`Downloaded "${title}" (.md)`);
  };

  const handleLaunchMockExam = async () => {
    const chosen = activeEnrolledCourses.find(
      (c) => c.course.id === examCourseId,
    )?.course;
    if (!chosen) {
      setExamError('Enroll in a course first to launch its AI Mock Exam.');
      return;
    }
    setExamError(null);
    setLatestGradedAttempt(null);
    setGeneratingExam(true);
    try {
      const generated = await generateAiMockExam({
        courseTitle: chosen.title,
        examType: chosen.mockExamConfig.examType,
        focusArea: examFocusArea.trim() || undefined,
      });
      setActiveExamSession({
        course: chosen,
        instructions: generated.instructions,
        questions: generated.questions,
        answers: generated.questions.map(() => ''),
        remainingSeconds:
          (chosen.mockExamConfig.defaultDurationMinutes || 20) * 60,
        startedAtMs: Date.now(),
      });
    } catch (err) {
      setExamError(
        err instanceof Error
          ? err.message
          : 'Could not generate AI Mock Exam right now.',
      );
    } finally {
      setGeneratingExam(false);
    }
  };

  const handleSubmitMockExam = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !activeExamSession) {
      return;
    }
    setGradingExam(true);
    setExamError(null);
    try {
      const elapsedSeconds = Math.max(
        10,
        Math.round((Date.now() - activeExamSession.startedAtMs) / 1000),
      );
      const saved = await gradeAndSaveMockExam({
        customerUid: user.uid,
        courseId: activeExamSession.course.id,
        courseTitle: activeExamSession.course.title,
        examType: activeExamSession.course.mockExamConfig.examType,
        durationSeconds: elapsedSeconds,
        questions: activeExamSession.questions,
        userAnswers: activeExamSession.answers,
      });
      setMockAttempts((prev) => [saved, ...prev]);
      setLatestGradedAttempt(saved);
      setActiveExamSession(null);
      onNotifyToast(
        `Mock exam graded: ${saved.overallScoreLabel} (${saved.numericScore}/100).`,
      );
    } catch (err) {
      setExamError(
        err instanceof Error ? err.message : 'Grading failed. Please retry.',
      );
    } finally {
      setGradingExam(false);
    }
  };

  const handleCheckoutOfferSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !user.email || !checkoutOffer) {
      return;
    }
    const validation = validateOrderCheckout({
      customerName: checkoutName,
      customerWhatsapp: checkoutWhatsapp,
      paymentMethod: checkoutPayment,
      preferredSchedule: checkoutSchedule,
      notes: checkoutNotes,
    });
    if (!validation.isValid) {
      setCheckoutError(
        Object.values(validation.errors)[0] || 'Check form fields.',
      );
      return;
    }
    setCheckoutError(null);
    setSubmittingOrder(true);
    try {
      const res = await createOrder(
        {
          customerUid: user.uid,
          customerName: checkoutName,
          customerEmail: user.email,
          customerWhatsapp: checkoutWhatsapp,
          offer: checkoutOffer,
          paymentMethod: checkoutPayment,
          preferredSchedule: checkoutSchedule,
          notes: checkoutNotes,
        },
        siteConfig.contact.email,
      );
      setOrders((prev) => [res.order, ...prev]);
      setCheckoutOffer(null);
      onClearInitialOffer();
      setCheckoutNotes('');
      setCheckoutSchedule('');
      setActiveTab('orders');
      onNotifyToast(`Order ${res.order.id} placed successfully.`);
    } catch {
      setCheckoutError('Failed to place order. Please try again.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleRequestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) {
      return;
    }
    const validation = validateOfferRequestForm({
      customerName: reqName,
      whatsappNumber: reqWhatsapp,
      requestType: reqType,
      topic: reqTopic,
      preferredDate: reqDate,
      preferredTime: reqTime,
      timezone: reqTimezone,
      budgetNote: reqBudget,
      details: reqDetails,
    });
    if (!validation.isValid) {
      setReqErrors(validation.errors as Record<string, string>);
      return;
    }
    setReqErrors({});
    setSubmittingRequest(true);
    try {
      const res = await createOfferRequest(
        {
          customerUid: user.uid,
          customerName: reqName,
          customerEmail: user.email,
          whatsappNumber: reqWhatsapp,
          requestType: reqType,
          topic: reqTopic,
          preferredDate: reqDate,
          preferredTime: reqTime,
          timezone: reqTimezone,
          budgetNote: reqBudget,
          details: reqDetails,
        },
        siteConfig.contact.email,
      );
      setRequests((prev) => [res.request, ...prev]);
      setReqDetails('');
      setReqBudget('');
      setActiveTab('orders');
      onNotifyToast(`1-on-1 request ${res.request.id} submitted.`);
    } catch {
      setReqErrors({
        details: 'Could not submit request right now. Please try again.',
      });
    } finally {
      setSubmittingRequest(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) {
      return;
    }
    setSavingProfile(true);
    try {
      await upsertCustomerProfile(
        {
          uid: user.uid,
          name: profName.trim() || user.displayName || 'Scholar',
          email: user.email,
          whatsapp: profWhatsapp.trim(),
          countryCity: profCountryCity.trim(),
          educationLevel: profEduLevel.trim(),
          targetGoal: profGoal.trim(),
        },
        Boolean(profile),
      );
      await onReloadProfile();
      onNotifyToast('Your private scholar profile has been saved.');
    } catch {
      onNotifyToast('Could not save profile changes.', 'info');
    } finally {
      setSavingProfile(false);
    }
  };

  const directWhatsAppHref = siteConfig.whatsappNumber
    ? buildWhatsAppHref(
        siteConfig.whatsappNumber,
        `Hello Sufyan Khan, I am ${profName || user?.displayName || 'a scholar'} contacting you from my Student Dashboard.`,
      )
    : null;

  if (!authReady) {
    return (
      <div className="py-20 text-center text-sm text-[#64748B] dark:text-slate-400">
        Verifying your private student session...
      </div>
    );
  }

  // Signed-out Guest View
  if (!user) {
    return (
      <div className="space-y-12 pb-16">
        <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-primary)]">
              PRIVATE STUDENT DASHBOARD · ZERO DATA LEAKS
            </p>
            <h1 className="mt-3 font-editorial text-[clamp(2.1rem,4vw,3.2rem)] font-semibold leading-[1.08] tracking-tight text-[#0F172A] [text-wrap:balance] dark:text-[#F8FAFC]">
              Your Courses, Study Vault &amp; AI Mock Exam Hub.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-[1.65] text-[#475569] sm:text-base dark:text-slate-300">
              Create your private student account or sign in to access enrolled IELTS, DET, SAT, Admissions, and Research courses, download study guides, take unlimited Gemini-scored mock exams, and book 1-on-1 mentorship.
            </p>

            <div className="mt-7 grid grid-cols-1 gap-3 border-y border-[#E5E2DC] py-5 sm:grid-cols-2 dark:border-slate-800">
              <div className="flex items-start gap-2.5 text-xs">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                <div>
                  <strong className="block text-[#0F172A] dark:text-white">
                    Strict Account Isolation
                  </strong>
                  <span className="text-[#64748B] dark:text-slate-400">
                    Your profile, scores, and notes are accessible solely to your verified user ID.
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2.5 text-xs">
                <Award className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-secondary)]" aria-hidden="true" />
                <div>
                  <strong className="block text-[#0F172A] dark:text-white">
                    Unlimited AI Mock Tests
                  </strong>
                  <span className="text-[#64748B] dark:text-slate-400">
                    Timed prompts with instant band scoring, mistake analysis &amp; progress charts.
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('courses')}
                className="cta-tactile rounded-lg border border-[#E5E2DC] bg-white px-4 py-2.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F8F7F4] dark:border-slate-700 dark:bg-[#111C2D] dark:text-white"
              >
                Preview Course Store →
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenAiAdvisor(
                    'Help me pick between IELTS, DET, SAT, or Admissions mentorship.',
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] px-4 py-2.5 text-xs font-semibold text-[var(--accent-primary)] dark:border-slate-700"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ask Nova AI Advisor</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <AuthPanel
              initialMode="signup"
              authError={authError}
              onEmailLogin={onEmailLogin}
              onEmailSignup={onEmailSignup}
              onGoogleSignIn={onGoogleSignIn}
            />
          </div>
        </section>
      </div>
    );
  }

  // Restricted Account Gate
  if (profile?.restricted) {
    return (
      <div className="mx-auto max-w-lg py-16">
        <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm dark:border-red-900/50 dark:bg-[#111C2D]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-editorial text-2xl font-semibold text-[#0F172A] dark:text-white">
            Account Temporarily Restricted
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
            Your student account ({user.email}) is currently paused by the administrator. Please reach out to{' '}
            <a
              href={`mailto:${siteConfig.contact.email}`}
              className="font-mono font-semibold text-[var(--accent-primary)] underline"
            >
              {siteConfig.contact.email}
            </a>{' '}
            to review your status.
          </p>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="mt-6 rounded-lg border border-[#E5E2DC] px-5 py-2.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F8F7F4] dark:border-slate-700 dark:text-white"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-16">
      {/* Verification reminder for email/password signups */}
      {!user.emailVerified && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex items-center gap-2.5">
            <MailCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Confirm your email address ({user.email}) via the verification link in your inbox for full account recovery.
            </span>
          </div>
          <button
            type="button"
            disabled={resendingVerify}
            onClick={() => void handleResendVerification()}
            className="rounded-lg border border-amber-400 bg-white px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200"
          >
            {resendingVerify ? 'Sending...' : 'Resend Verification Email'}
          </button>
        </div>
      )}

      {/* Dashboard Header */}
      <section className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-[#111C2D]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--accent-primary)]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>PRIVATE STUDENT DASHBOARD</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#64748B] dark:text-slate-400">
                {user.email}
              </span>
            </div>
            <h1 className="mt-2 font-editorial text-2xl font-semibold text-[#0F172A] sm:text-3xl dark:text-white">
              Welcome, {profName || user.displayName || 'Scholar'}
            </h1>
            <p className="mt-1 text-xs text-[#475569] sm:text-sm dark:text-slate-300">
              {profile?.educationLevel || 'Independent Scholar'}
              {profile?.countryCity ? ` · ${profile.countryCity}` : ''}
              {profile?.targetGoal ? ` · Goal: ${profile.targetGoal}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-secondary)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Admin Console</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('courses')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>Course Store</span>
            </button>

            <button
              type="button"
              onClick={() => setOffersModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0"
            >
              <Package className="h-3.5 w-3.5 text-[var(--accent-secondary)]" aria-hidden="true" />
              <span>Mentorship Offers</span>
            </button>

            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] px-3.5 py-2 text-xs font-medium text-[#475569] hover:bg-[#F8F7F4] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Quantitative Student Metrics Strip */}
        <div className="mt-6 grid grid-cols-2 divide-y divide-[#E5E2DC] border-y border-[#E5E2DC] sm:grid-cols-4 sm:divide-x sm:divide-y-0 dark:divide-slate-800 dark:border-slate-800">
          <div className="py-3 pr-4 sm:px-5 first:pl-0">
            <div className="font-mono text-xl font-bold tabular-nums text-[#0F172A] dark:text-white">
              {activeEnrolledCourses.length}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-slate-400">
              Active Courses
            </div>
          </div>
          <div className="py-3 pl-4 sm:px-5">
            <div className="font-mono text-xl font-bold tabular-nums text-[var(--accent-primary)]">
              {mockTrend.totalAttempts}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-slate-400">
              AI Mock Exams Taken
            </div>
          </div>
          <div className="py-3 pr-4 sm:px-5">
            <div className="font-mono text-xl font-bold tabular-nums text-[var(--accent-secondary)]">
              {mockTrend.totalAttempts > 0 ? `${mockTrend.bestScore}/100` : '—'}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-slate-400">
              Best Mock Score
            </div>
          </div>
          <div className="py-3 pl-4 sm:px-5 last:pr-0">
            <div className="font-mono text-xl font-bold tabular-nums text-[#0F172A] dark:text-white">
              {orders.length + requests.length}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-slate-400">
              Orders &amp; 1:1 Bookings
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Student dashboard sections"
          className="mt-6 flex flex-wrap items-center gap-1.5"
        >
          {(
            [
              {
                id: 'vault',
                label: `My Courses & Study Vault (${activeEnrolledCourses.length})`,
                icon: BookOpen,
              },
              {
                id: 'exams',
                label: `AI Mock Exam Engine (${mockAttempts.length})`,
                icon: GraduationCap,
              },
              {
                id: 'request',
                label: '1-on-1 WhatsApp & Requests',
                icon: PhoneCall,
              },
              {
                id: 'orders',
                label: `My Orders & Enrollments (${enrollments.length + orders.length + requests.length})`,
                icon: Package,
              },
              {
                id: 'profile',
                label: 'Profile & Privacy',
                icon: UserIcon,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'border border-[#E5E2DC] bg-[#F8F7F4] text-[#475569] hover:text-[#0F172A] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {dataError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
        >
          {dataError}
        </div>
      )}

      {/* TAB 1: MY COURSES & STUDY VAULT */}
      {activeTab === 'vault' && (
        <section className="space-y-6">
          {activeEnrolledCourses.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-10 text-center dark:border-slate-800 dark:bg-[#111C2D]">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
                <BookOpen className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-editorial text-2xl font-semibold text-[#0F172A] dark:text-white">
                Your Study Vault is Ready to Unlock
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm text-[#475569] dark:text-slate-300">
                Enroll in any course from our IELTS, DET, SAT, Global Admissions, or Research catalog (including Scholarship Fee-Waiver options) to unlock module tracking, downloadable notes, and unlimited AI Mock Exams.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('courses')}
                  className="cta-tactile rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                >
                  Browse Courses &amp; Enroll →
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('request')}
                  className="rounded-lg border border-[#E5E2DC] px-5 py-2.5 text-xs font-semibold text-[#0F172A] dark:border-slate-700 dark:text-white"
                >
                  Book 1-on-1 Guidance
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Enrolled Courses Selector */}
              <div className="space-y-3 lg:col-span-4">
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                  Enrolled Courses ({activeEnrolledCourses.length})
                </h2>
                {activeEnrolledCourses.map(({ enrollment, course }) => {
                  const totalLessons = course.syllabusModules.reduce(
                    (sum, m) => sum + m.lessons.length,
                    0,
                  );
                  const prog = computeLessonProgress(
                    enrollment.completedLessons,
                    totalLessons,
                  );
                  const isSelected =
                    currentVaultSelection?.course.id === course.id;

                  return (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => {
                        setSelectedCourseId(course.id);
                        setActiveResourceId(null);
                      }}
                      className={`w-full rounded-xl border p-4 text-left transition-all ${
                        isSelected
                          ? 'border-[var(--accent-primary)] bg-white shadow-sm dark:bg-[#111C2D]'
                          : 'border-[#E5E2DC] bg-white/80 hover:border-[var(--accent-primary)]/40 dark:border-slate-800 dark:bg-[#111C2D]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="font-semibold text-[var(--accent-primary)]">
                          {course.category}
                        </span>
                        <span className="tabular-nums text-[#64748B] dark:text-slate-400">
                          {prog.percent}%
                        </span>
                      </div>
                      <div className="mt-1 font-editorial text-lg font-semibold text-[#0F172A] dark:text-white">
                        {course.title}
                      </div>
                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E2DC] dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                          style={{ width: `${prog.percent}%` }}
                        />
                      </div>
                      <div className="mt-1.5 font-mono text-[10px] text-[#64748B] dark:text-slate-400">
                        {prog.completedCount} / {prog.totalCount} lessons checked
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Course Syllabus + Study Guides */}
              {currentVaultSelection && (
                <div className="space-y-6 lg:col-span-8">
                  <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 dark:border-slate-800 dark:bg-[#111C2D]">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E2DC] pb-4 dark:border-slate-800">
                      <div>
                        <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                          {currentVaultSelection.course.category} · ACTIVE SYLLABUS
                        </p>
                        <h3 className="mt-1 font-editorial text-2xl font-semibold text-[#0F172A] dark:text-white">
                          {currentVaultSelection.course.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setExamCourseId(currentVaultSelection.course.id);
                          setActiveTab('exams');
                        }}
                        className="cta-tactile inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                      >
                        <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Take AI Mock Exam</span>
                      </button>
                    </div>

                    <div className="mt-5 space-y-4">
                      {currentVaultSelection.course.syllabusModules.map((mod) => (
                        <div
                          key={mod.id}
                          className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-4 dark:border-slate-800 dark:bg-[#0B111E]"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                              {mod.title}
                            </h4>
                            <span className="font-mono text-[11px] text-[var(--accent-primary)]">
                              {mod.duration}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#475569] dark:text-slate-300">
                            {mod.summary}
                          </p>

                          <div className="mt-3 space-y-2">
                            {mod.lessons.map((lesson, idx) => {
                              const lessonKey = `${mod.id}::${idx}`;
                              const checked =
                                currentVaultSelection.enrollment.completedLessons.includes(
                                  lessonKey,
                                );
                              return (
                                <label
                                  key={lessonKey}
                                  className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#E5E2DC] bg-white px-3 py-2 text-xs transition-colors hover:border-[var(--accent-primary)]/40 dark:border-slate-800 dark:bg-[#111C2D]"
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    disabled={togglingLessonKey === lessonKey}
                                    onChange={() =>
                                      void handleToggleLesson(
                                        currentVaultSelection.enrollment,
                                        lessonKey,
                                      )
                                    }
                                    className="accent-[var(--accent-primary)]"
                                  />
                                  <span
                                    className={
                                      checked
                                        ? 'text-[#64748B] line-through dark:text-slate-400'
                                        : 'font-medium text-[#0F172A] dark:text-slate-100'
                                    }
                                  >
                                    {lesson}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Study Notes & Downloadable Vault */}
                  <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 dark:border-slate-800 dark:bg-[#111C2D]">
                    <div className="flex flex-col gap-3 border-b border-[#E5E2DC] pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                      <div>
                        <h3 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
                          Study Guides &amp; Downloadable Vault
                        </h3>
                        <p className="text-xs text-[#64748B] dark:text-slate-400">
                          Read frameworks in-browser or export clean `.md` study sheets.
                        </p>
                      </div>
                      <div className="relative w-full sm:w-56">
                        <Search
                          className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={resourceFilter}
                          onChange={(e) => setResourceFilter(e.target.value)}
                          placeholder="Filter guides..."
                          className="w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] py-1.5 pr-3 pl-8 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="mt-4 space-y-3">
                      {currentVaultSelection.course.resources
                        .filter(
                          (r) =>
                            !resourceFilter.trim() ||
                            r.title
                              .toLowerCase()
                              .includes(resourceFilter.toLowerCase()) ||
                            r.summary
                              .toLowerCase()
                              .includes(resourceFilter.toLowerCase()),
                        )
                        .map((res) => {
                          const expanded = activeResourceId === res.id;
                          return (
                            <div
                              key={res.id}
                              className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-4 dark:border-slate-800 dark:bg-[#0B111E]"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-start gap-2.5">
                                  <FileText
                                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                                    aria-hidden="true"
                                  />
                                  <div>
                                    <div className="text-sm font-semibold text-[#0F172A] dark:text-white">
                                      {res.title}
                                    </div>
                                    <div className="font-mono text-[10px] text-[#64748B] dark:text-slate-400">
                                      {res.format} · {res.summary}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActiveResourceId(expanded ? null : res.id)
                                    }
                                    className="rounded-lg border border-[#E5E2DC] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-gray-50 dark:border-slate-700 dark:bg-[#111C2D] dark:text-white"
                                  >
                                    {expanded ? 'Hide Reader' : 'Read Guide'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDownloadResource(
                                        res.title,
                                        res.contentMarkdown,
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                                  >
                                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Download (.md)</span>
                                  </button>
                                </div>
                              </div>

                              {expanded && (
                                <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-lg border border-[#E5E2DC] bg-white p-4 font-sans text-xs leading-relaxed text-[#334155] dark:border-slate-800 dark:bg-[#111C2D] dark:text-slate-200">
                                  {res.contentMarkdown}
                                </pre>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: UNLIMITED AI MOCK EXAM ENGINE */}
      {activeTab === 'exams' && (
        <section className="space-y-6">
          {/* Exam Generator Controls (hidden while an exam is actively running) */}
          {!activeExamSession && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#111C2D]">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                  GEMINI AI MOCK ENGINE
                </div>
                <h2 className="mt-1.5 font-editorial text-2xl font-semibold text-[#0F172A] dark:text-white">
                  Launch a New Mock Assessment
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                  Every enrolled course grants unlimited timed simulations with calibrated AI scoring, band breakdowns, and step-by-step mistake feedback.
                </p>

                {activeEnrolledCourses.length === 0 ? (
                  <div className="mt-5 rounded-xl border border-dashed border-[#E5E2DC] p-5 text-xs dark:border-slate-700">
                    <p className="font-medium text-[#0F172A] dark:text-white">
                      No active course enrollments yet.
                    </p>
                    <p className="mt-1 text-[#64748B] dark:text-slate-400">
                      Enroll in IELTS, DET, SAT, Admissions, or Research first to unlock its AI Mock Simulator.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('courses')}
                      className="mt-3 rounded-lg bg-[var(--accent-primary)] px-4 py-2 font-semibold text-white"
                    >
                      Go to Course Store
                    </button>
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    <div>
                      <label
                        htmlFor="exam-course-select"
                        className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        Select Enrolled Course
                      </label>
                      <select
                        id="exam-course-select"
                        value={examCourseId}
                        onChange={(e) => setExamCourseId(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                      >
                        {activeEnrolledCourses.map(({ course }) => (
                          <option key={course.id} value={course.id}>
                            {course.title} ({course.mockExamConfig.targetScoreLabel})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="exam-focus-area"
                        className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        Focus Area (Optional)
                      </label>
                      <input
                        id="exam-focus-area"
                        type="text"
                        value={examFocusArea}
                        onChange={(e) => setExamFocusArea(e.target.value)}
                        placeholder="e.g. Task 2 Essays, Desmos Quadratics, Reading Inference"
                        className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                      />
                    </div>

                    {examError && (
                      <p
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                      >
                        {examError}
                      </p>
                    )}

                    <button
                      type="button"
                      disabled={generatingExam}
                      onClick={() => void handleLaunchMockExam()}
                      className="cta-tactile inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
                    >
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {generatingExam
                          ? 'Generating Timed Exam...'
                          : 'Launch AI Mock Exam'}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* SVG Score Progression Chart */}
              <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#111C2D]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                      <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Score Progression</span>
                    </div>
                    <h3 className="mt-1 font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
                      Performance Trajectory (0–100 Scale)
                    </h3>
                  </div>
                  {mockTrend.totalAttempts > 0 && (
                    <span className="font-mono text-xs text-[#475569] dark:text-slate-300">
                      Avg: <strong>{mockTrend.averageScore}</strong> · Best:{' '}
                      <strong>{mockTrend.bestScore}</strong>
                    </span>
                  )}
                </div>

                {mockTrend.chartPoints.length === 0 ? (
                  <div className="mt-6 flex h-44 items-center justify-center rounded-xl border border-dashed border-[#E5E2DC] text-xs text-[#64748B] dark:border-slate-700 dark:text-slate-400">
                    Complete your first AI Mock Exam to plot your live score trend.
                  </div>
                ) : (
                  <div className="mt-5">
                    <svg
                      viewBox="0 0 560 180"
                      className="h-44 w-full overflow-visible"
                      role="img"
                      aria-label="Mock exam score progression line chart"
                    >
                      {/* Horizontal reference lines */}
                      {[25, 50, 75, 100].map((tick) => {
                        const y = 150 - (tick / 100) * 125;
                        return (
                          <g key={tick}>
                            <line
                              x1="36"
                              y1={y}
                              x2="540"
                              y2={y}
                              stroke="currentColor"
                              className="text-[#E5E2DC] dark:text-slate-800"
                              strokeDasharray="3 3"
                            />
                            <text
                              x="0"
                              y={y + 4}
                              fontSize="10"
                              fill="currentColor"
                              className="fill-[#64748B] font-mono"
                            >
                              {tick}
                            </text>
                          </g>
                        );
                      })}

                      {/* Polyline */}
                      {mockTrend.chartPoints.length > 1 && (
                        <polyline
                          fill="none"
                          stroke="var(--accent-primary)"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={mockTrend.chartPoints
                            .map((pt, idx) => {
                              const x =
                                46 +
                                (idx / (mockTrend.chartPoints.length - 1)) * 484;
                              const y = 150 - (pt.score / 100) * 125;
                              return `${x},${y}`;
                            })
                            .join(' ')}
                        />
                      )}

                      {/* Data points */}
                      {mockTrend.chartPoints.map((pt, idx) => {
                        const x =
                          mockTrend.chartPoints.length === 1
                            ? 280
                            : 46 +
                              (idx / (mockTrend.chartPoints.length - 1)) * 484;
                        const y = 150 - (pt.score / 100) * 125;
                        return (
                          <g key={pt.id}>
                            <circle
                              cx={x}
                              cy={y}
                              r="5"
                              fill="var(--accent-primary)"
                              stroke="#FFFFFF"
                              strokeWidth="2"
                            />
                            <text
                              x={x}
                              y={y - 10}
                              textAnchor="middle"
                              fontSize="10"
                              className="fill-[#0F172A] font-mono font-semibold dark:fill-white"
                            >
                              {pt.score}
                            </text>
                            <text
                              x={x}
                              y={170}
                              textAnchor="middle"
                              fontSize="9"
                              className="fill-[#64748B] font-mono"
                            >
                              #{idx + 1}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Active Running Timed Exam */}
          {activeExamSession && (
            <form
              onSubmit={handleSubmitMockExam}
              className="space-y-6 rounded-2xl border border-[var(--accent-primary)]/40 bg-white p-6 shadow-md sm:p-8 dark:bg-[#111C2D]"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E2DC] pb-4 dark:border-slate-800">
                <div>
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                    LIVE AI MOCK · {activeExamSession.course.category}
                  </span>
                  <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#0F172A] dark:text-white">
                    {activeExamSession.course.title}
                  </h2>
                  <p className="mt-1 text-xs text-[#475569] dark:text-slate-300">
                    {activeExamSession.instructions}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2 font-mono text-sm font-bold tabular-nums text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white">
                    <Clock className="h-4 w-4 text-[var(--accent-secondary)]" aria-hidden="true" />
                    <span>{formatTimer(activeExamSession.remainingSeconds)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveExamSession(null)}
                    className="rounded-lg border border-[#E5E2DC] px-3 py-2 text-xs font-medium text-[#64748B] hover:text-red-600 dark:border-slate-700"
                  >
                    Exit Exam
                  </button>
                </div>
              </div>

              <div className="space-y-5">
                {activeExamSession.questions.map((q, qIdx) => (
                  <div
                    key={q.id || qIdx}
                    className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-5 dark:border-slate-800 dark:bg-[#0B111E]"
                  >
                    <div className="flex items-center justify-between font-mono text-[11px] text-[var(--accent-primary)]">
                      <span>
                        Question {qIdx + 1} · {q.section}
                      </span>
                      <span>{q.points} pts</span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm font-medium leading-relaxed text-[#0F172A] dark:text-white">
                      {q.prompt}
                    </p>

                    {q.questionType === 'mcq' && q.options.length > 0 ? (
                      <div className="mt-3 space-y-2">
                        {q.options.map((opt) => (
                          <label
                            key={opt}
                            className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#E5E2DC] bg-white px-3.5 py-2.5 text-xs text-[#0F172A] hover:border-[var(--accent-primary)]/40 dark:border-slate-800 dark:bg-[#111C2D] dark:text-slate-200"
                          >
                            <input
                              type="radio"
                              name={`mock-q-${qIdx}`}
                              value={opt}
                              checked={activeExamSession.answers[qIdx] === opt}
                              onChange={(e) => {
                                const next = [...activeExamSession.answers];
                                next[qIdx] = e.target.value;
                                setActiveExamSession({
                                  ...activeExamSession,
                                  answers: next,
                                });
                              }}
                              className="accent-[var(--accent-primary)]"
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <textarea
                        rows={q.questionType === 'essay' ? 6 : 3}
                        value={activeExamSession.answers[qIdx] ?? ''}
                        onChange={(e) => {
                          const next = [...activeExamSession.answers];
                          next[qIdx] = e.target.value;
                          setActiveExamSession({
                            ...activeExamSession,
                            answers: next,
                          });
                        }}
                        placeholder="Type your response here..."
                        className="mt-3 w-full rounded-lg border border-[#E5E2DC] bg-white px-3.5 py-2.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#111C2D] dark:text-white"
                      />
                    )}
                  </div>
                ))}
              </div>

              {examError && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {examError}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-[#E5E2DC] pt-4 dark:border-slate-800">
                <button
                  type="submit"
                  disabled={gradingExam}
                  className="cta-tactile rounded-lg bg-[var(--accent-primary)] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
                >
                  {gradingExam
                    ? 'AI Grading Answers...'
                    : 'Submit & Grade Exam'}
                </button>
              </div>
            </form>
          )}

          {/* Latest Graded Result Card */}
          {latestGradedAttempt && !activeExamSession && (
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50/70 p-6 dark:border-emerald-800 dark:bg-emerald-950/20">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    EVALUATION COMPLETE · {latestGradedAttempt.courseTitle}
                  </span>
                  <h3 className="mt-1 font-editorial text-2xl font-semibold text-[#0F172A] dark:text-white">
                    {latestGradedAttempt.overallScoreLabel} ({latestGradedAttempt.numericScore}/100)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setLatestGradedAttempt(null)}
                  className="text-xs font-semibold text-[#64748B] hover:text-[#0F172A]"
                >
                  Dismiss
                </button>
              </div>

              {latestGradedAttempt.bandBreakdown.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {latestGradedAttempt.bandBreakdown.map((band) => (
                    <div
                      key={band.section}
                      className="rounded-xl border border-emerald-200 bg-white p-3 dark:border-emerald-900 dark:bg-[#111C2D]"
                    >
                      <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                        {band.section}
                      </div>
                      <div className="mt-1 font-mono text-sm font-bold text-[#0F172A] dark:text-white">
                        {band.score} / {band.maxScore}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <p className="mt-4 text-xs leading-relaxed text-[#0F172A] dark:text-slate-200">
                {latestGradedAttempt.feedback}
              </p>

              {latestGradedAttempt.mistakes.length > 0 && (
                <div className="mt-4 space-y-2.5">
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-slate-300">
                    Mistake Diagnostics ({latestGradedAttempt.mistakes.length})
                  </div>
                  {latestGradedAttempt.mistakes.map((m, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-emerald-200 bg-white p-3.5 text-xs dark:border-emerald-900 dark:bg-[#111C2D]"
                    >
                      <div className="font-semibold text-[#0F172A] dark:text-white">
                        {m.questionPrompt}
                      </div>
                      <div className="mt-1 text-red-700 dark:text-red-400">
                        Your Answer: {m.userAnswer || '(Blank)'}
                      </div>
                      <div className="mt-1 text-emerald-700 dark:text-emerald-400">
                        Correct Guidance: {m.correctGuidance}
                      </div>
                      <p className="mt-1 text-[#475569] dark:text-slate-300">
                        {m.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Past Exam History */}
          {!activeExamSession && mockAttempts.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                Completed AI Mock Assessments ({mockAttempts.length})
              </h3>
              {mockAttempts.map((attempt) => {
                const open = expandedAttemptId === attempt.id;
                return (
                  <article
                    key={attempt.id}
                    className="rounded-xl border border-[#E5E2DC] bg-white p-5 dark:border-slate-800 dark:bg-[#111C2D]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-mono text-[11px] text-[var(--accent-primary)]">
                          {attempt.examType} · {attempt.submittedAt} ·{' '}
                          {Math.round(attempt.durationSeconds / 60)}m spent
                        </div>
                        <h4 className="mt-0.5 font-editorial text-lg font-semibold text-[#0F172A] dark:text-white">
                          {attempt.courseTitle} — {attempt.overallScoreLabel} (
                          {attempt.numericScore}/100)
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedAttemptId(open ? null : attempt.id)
                        }
                        className="rounded-lg border border-[#E5E2DC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] dark:border-slate-700 dark:text-white"
                      >
                        {open ? 'Hide Review' : 'Review Mistakes'}
                      </button>
                    </div>

                    {open && (
                      <div className="mt-4 space-y-3 border-t border-[#E5E2DC] pt-4 text-xs dark:border-slate-800">
                        <p className="leading-relaxed text-[#334155] dark:text-slate-300">
                          {attempt.feedback}
                        </p>
                        {attempt.mistakes.map((m, i) => (
                          <div
                            key={i}
                            className="rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] p-3 dark:border-slate-800 dark:bg-[#0B111E]"
                          >
                            <div className="font-semibold text-[#0F172A] dark:text-white">
                              {m.questionPrompt}
                            </div>
                            <div className="mt-1 text-emerald-700 dark:text-emerald-400">
                              Guidance: {m.correctGuidance}
                            </div>
                            <div className="mt-0.5 text-[#475569] dark:text-slate-300">
                              {m.explanation}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: 1-ON-1 WHATSAPP & CUSTOM REQUESTS */}
      {activeTab === 'request' && (
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 sm:p-7 dark:border-slate-800 dark:bg-[#111C2D]">
              <p className="font-mono text-xs font-medium text-[var(--accent-primary)]">
                BESPOKE CONSULTATION
              </p>
              <h2 className="mt-2 font-editorial text-2xl font-semibold text-[#0F172A] dark:text-white">
                Request Custom Offers &amp; 1-on-1 Sessions
              </h2>
              <p className="mt-3 text-xs leading-[1.65] text-[#475569] sm:text-sm dark:text-slate-300">
                Book a live 1-on-1 WhatsApp voice/chat session, schedule a 1-on-1 video strategy call, or request a tailored package built around your exact university deadlines.
              </p>

              <div className="mt-6 space-y-3 border-t border-[#E5E2DC] pt-5 text-xs text-[#334155] dark:border-slate-800 dark:text-slate-300">
                <div className="flex items-start gap-2.5">
                  <MessageCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                  <span>
                    <strong>1-on-1 WhatsApp Session:</strong> Fast voice or chat mentorship for profile audits, MOI letters, and essay hooks.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <PhoneCall
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                  <span>
                    <strong>1-on-1 Video/Voice Call:</strong> Deep-dive screen-shared walkthroughs of Common App, Scoir, or research design.
                  </span>
                </div>
              </div>

              {directWhatsAppHref && (
                <a
                  href={directWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-600/30 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-200"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Open Direct WhatsApp Chat</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleRequestSubmit}
              noValidate
              className="space-y-4 rounded-2xl border border-[#E5E2DC] bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#111C2D]"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="req-type"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    Session / Request Type
                  </label>
                  <select
                    id="req-type"
                    value={reqType}
                    onChange={(e) =>
                      setReqType(e.target.value as OfferRequestType)
                    }
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  >
                    <option value="1-on-1 WhatsApp Session">
                      1-on-1 WhatsApp Session
                    </option>
                    <option value="1-on-1 Video/Voice Call">
                      1-on-1 Video/Voice Call
                    </option>
                    <option value="Custom Offer Package">
                      Custom Offer Package
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="req-topic"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    Primary Topic
                  </label>
                  <select
                    id="req-topic"
                    value={reqTopic}
                    onChange={(e) =>
                      setReqTopic(e.target.value as OfferRequestTopic)
                    }
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  >
                    <option value="University Admissions">
                      University Admissions
                    </option>
                    <option value="Research Collaboration">
                      Research Collaboration
                    </option>
                    <option value="Essay & Narrative">
                      Essay &amp; Narrative
                    </option>
                    <option value="Scholarship & Fee Waiver">
                      Scholarship &amp; Fee Waiver
                    </option>
                    <option value="Custom Mentorship">Custom Mentorship</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="req-name"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    Your Name
                  </label>
                  <input
                    id="req-name"
                    type="text"
                    value={reqName}
                    onChange={(e) => setReqName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                  {reqErrors.customerName && (
                    <p className="mt-1 text-xs text-red-600">
                      {reqErrors.customerName}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="req-wa"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    WhatsApp Number
                  </label>
                  <input
                    id="req-wa"
                    type="text"
                    value={reqWhatsapp}
                    onChange={(e) => setReqWhatsapp(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                  {reqErrors.whatsappNumber && (
                    <p className="mt-1 text-xs text-red-600">
                      {reqErrors.whatsappNumber}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="req-date"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    Preferred Date
                  </label>
                  <input
                    id="req-date"
                    type="date"
                    value={reqDate}
                    onChange={(e) => setReqDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="req-time"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    Preferred Time
                  </label>
                  <input
                    id="req-time"
                    type="text"
                    value={reqTime}
                    onChange={(e) => setReqTime(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="req-tz"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    Timezone
                  </label>
                  <input
                    id="req-tz"
                    type="text"
                    value={reqTimezone}
                    onChange={(e) => setReqTimezone(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="req-budget"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                >
                  Budget or Fee-Waiver Note (Optional)
                </label>
                <input
                  id="req-budget"
                  type="text"
                  value={reqBudget}
                  onChange={(e) => setReqBudget(e.target.value)}
                  placeholder="Standard package or scholarship waiver request"
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="req-details"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                >
                  Call Agenda / Details *
                </label>
                <textarea
                  id="req-details"
                  rows={4}
                  value={reqDetails}
                  onChange={(e) => setReqDetails(e.target.value)}
                  placeholder="Share what you want to cover during your 1-on-1 call..."
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
                {reqErrors.details && (
                  <p className="mt-1 text-xs text-red-600">{reqErrors.details}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submittingRequest}
                className="cta-tactile rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
              >
                {submittingRequest
                  ? 'Submitting...'
                  : 'Submit 1-on-1 / Custom Request'}
              </button>
            </form>
          </div>
        </section>
      )}

      {/* TAB 4: MY ORDERS, ENROLLMENTS & SESSIONS */}
      {activeTab === 'orders' && (
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
              Your Enrollments, Offer Orders &amp; 1-on-1 Bookings
            </h2>
            <button
              type="button"
              onClick={() => {
                void loadDashboardRecords();
                void onEnrollmentsChanged();
              }}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] dark:border-slate-800 dark:bg-[#111C2D] dark:text-slate-200"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Course Enrollments */}
            <div className="space-y-3">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                Course Enrollments ({enrollments.length})
              </h3>
              {enrollments.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#E5E2DC] p-5 text-xs text-[#64748B] dark:border-slate-700">
                  No courses unlocked yet.
                </p>
              ) : (
                enrollments.map((enr) => (
                  <article
                    key={enr.id}
                    className="rounded-xl border border-[#E5E2DC] bg-white p-4 dark:border-slate-800 dark:bg-[#111C2D]"
                  >
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="text-[var(--accent-primary)]">
                        {enr.courseCategory}
                      </span>
                      <span className="uppercase text-[var(--accent-secondary)]">
                        {enr.status}
                      </span>
                    </div>
                    <h4 className="mt-1 font-editorial text-lg font-semibold text-[#0F172A] dark:text-white">
                      {enr.courseTitle}
                    </h4>
                    <div className="mt-2 font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                      {enr.enrolledAt} ·{' '}
                      {enr.feeWaiver
                        ? 'Scholarship Fee Waiver ($0)'
                        : `$${enr.amountPaidUsd}`}
                      {enr.couponCode ? ` (${enr.couponCode})` : ''}
                    </div>
                  </article>
                ))
              )}
            </div>

            {/* Purchased Mentorship Offers */}
            <div className="space-y-3">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                Offer Orders ({orders.length})
              </h3>
              {orders.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#E5E2DC] p-5 text-xs text-[#64748B] dark:border-slate-700">
                  No mentorship offer orders yet.
                </p>
              ) : (
                orders.map((order) => (
                  <article
                    key={order.id}
                    className="rounded-xl border border-[#E5E2DC] bg-white p-4 dark:border-slate-800 dark:bg-[#111C2D]"
                  >
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="text-[var(--accent-primary)]">
                        {order.id}
                      </span>
                      <span className="uppercase text-[var(--accent-secondary)]">
                        {order.status.replace('_', ' ')}
                      </span>
                    </div>
                    <h4 className="mt-1 font-editorial text-lg font-semibold text-[#0F172A] dark:text-white">
                      {order.offerTitle}
                    </h4>
                    <div className="mt-2 font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                      {order.submittedAt} ·{' '}
                      {order.amountUsd === 0 ? 'Waived ($0)' : `$${order.amountUsd}`}
                    </div>
                    {order.adminNotes && (
                      <div className="mt-2 rounded-lg bg-[#F8F7F4] p-2.5 text-xs text-[#0F172A] dark:bg-slate-800/70 dark:text-slate-200">
                        <strong>Update:</strong> {order.adminNotes}
                      </div>
                    )}
                    {order.status === 'pending_confirmation' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await cancelCustomerOrder(order.id);
                          void loadDashboardRecords();
                        }}
                        className="mt-2 text-xs font-medium text-red-600 hover:underline dark:text-red-400"
                      >
                        Cancel Pending Order
                      </button>
                    )}
                  </article>
                ))
              )}
            </div>

            {/* 1-on-1 Requests */}
            <div className="space-y-3">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                1-on-1 Sessions ({requests.length})
              </h3>
              {requests.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#E5E2DC] p-5 text-xs text-[#64748B] dark:border-slate-700">
                  No 1-on-1 requests yet.
                </p>
              ) : (
                requests.map((reqItem) => (
                  <article
                    key={reqItem.id}
                    className="rounded-xl border border-[#E5E2DC] bg-white p-4 dark:border-slate-800 dark:bg-[#111C2D]"
                  >
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="text-[var(--accent-primary)]">
                        {reqItem.requestType}
                      </span>
                      <span className="uppercase text-[var(--accent-secondary)]">
                        {reqItem.status}
                      </span>
                    </div>
                    <h4 className="mt-1 font-editorial text-lg font-semibold text-[#0F172A] dark:text-white">
                      {reqItem.topic}
                    </h4>
                    <div className="mt-1 font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                      {reqItem.preferredDate} @ {reqItem.preferredTime} (
                      {reqItem.timezone})
                    </div>
                    {reqItem.adminResponse && (
                      <div className="mt-2 rounded-lg bg-[#F8F7F4] p-2.5 text-xs text-[#0F172A] dark:bg-slate-800/70 dark:text-slate-200">
                        <strong>Sufyan Khan:</strong> {reqItem.adminResponse}
                      </div>
                    )}
                    {reqItem.meetingLink && isSafeHttpUrl(reqItem.meetingLink) && (
                      <a
                        href={reqItem.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <span>Join Call</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                    {reqItem.status === 'requested' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await cancelCustomerOfferRequest(reqItem.id);
                          void loadDashboardRecords();
                        }}
                        className="mt-2 block text-xs font-medium text-red-600 hover:underline dark:text-red-400"
                      >
                        Withdraw Request
                      </button>
                    )}
                  </article>
                ))
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 5: PROFILE & PRIVACY */}
      {activeTab === 'profile' && (
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSaveProfile}
            className="space-y-4 rounded-2xl border border-[#E5E2DC] bg-white p-6 sm:p-8 lg:col-span-7 dark:border-slate-800 dark:bg-[#111C2D]"
          >
            <h2 className="font-editorial text-2xl font-semibold text-[#0F172A] dark:text-white">
              Student Onboarding Profile
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="dash-prof-name"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                >
                  Full Name
                </label>
                <input
                  id="dash-prof-name"
                  type="text"
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="dash-prof-country"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                >
                  Country / City
                </label>
                <input
                  id="dash-prof-country"
                  type="text"
                  value={profCountryCity}
                  onChange={(e) => setProfCountryCity(e.target.value)}
                  placeholder="Pakistan / Chakdara"
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="dash-prof-edu"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                >
                  Current Education Level
                </label>
                <select
                  id="dash-prof-edu"
                  value={profEduLevel}
                  onChange={(e) => setProfEduLevel(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                >
                  {EDUCATION_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="dash-prof-wa"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                >
                  WhatsApp / Phone
                </label>
                <input
                  id="dash-prof-wa"
                  type="text"
                  value={profWhatsapp}
                  onChange={(e) => setProfWhatsapp(e.target.value)}
                  placeholder="+92 300 1234567"
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="dash-prof-goal"
                className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
              >
                Target Goal
              </label>
              <textarea
                id="dash-prof-goal"
                rows={3}
                value={profGoal}
                onChange={(e) => setProfGoal(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="cta-tactile rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
            >
              {savingProfile ? 'Saving Profile...' : 'Save Profile'}
            </button>
          </form>

          <div className="space-y-4 rounded-2xl border border-[#E5E2DC] bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#111C2D]">
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Data Privacy Guarantee</span>
            </div>
            <h3 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
              Row-Level Owner Isolation
            </h3>
            <p className="text-xs leading-relaxed text-[#475569] dark:text-slate-300">
              All Firestore reads and writes on your profile, course enrollments, lesson checkboxes, and AI mock exam attempts enforce strict ownership checks against your authenticated ID:
            </p>
            <div className="rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] p-3 font-mono text-[11px] text-[#0F172A] dark:border-slate-800 dark:bg-[#0B111E] dark:text-slate-200">
              UID: {user.uid}
              <br />
              Email Verified: {user.emailVerified ? 'Yes' : 'Pending'}
            </div>
            <p className="text-[11px] text-[#64748B] dark:text-slate-400">
              Standard students can never query or view any other student&apos;s data or founder inbox inquiries.
            </p>
          </div>
        </section>
      )}

      {/* Mentorship Offers Catalog Modal */}
      {offersModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mentorship Offers Catalog"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0F172A]/65 p-4 backdrop-blur-xs"
          onClick={() => setOffersModalOpen(false)}
        >
          <div
            className="max-h-[88vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-[#E5E2DC] bg-[#F8F7F4] p-6 shadow-2xl sm:p-8 dark:border-slate-800 dark:bg-[#0B111E]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-editorial text-2xl font-semibold text-[#0F172A] dark:text-white">
                Mentorship &amp; 1-on-1 Offers
              </h2>
              <button
                type="button"
                onClick={() => setOffersModalOpen(false)}
                aria-label="Close mentorship offers"
                className="rounded-lg border border-[#E5E2DC] bg-white p-1.5 text-[#64748B] dark:border-slate-700 dark:bg-[#111C2D]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <OffersCatalogView
              offers={offers}
              onSelectOfferToBuy={(offer) => {
                setOffersModalOpen(false);
                onAddToCart({
                  id: offer.id,
                  kind: 'offer',
                  title: offer.title,
                  category: offer.category,
                  priceUsd: offer.priceUsd,
                  originalPriceUsd: offer.priceUsd,
                  feeWaiverAvailable: offer.feeWaiverAvailable,
                  subtitle: `${offer.deliveryMode} · ${offer.duration}`,
                });
              }}
              onRequestCustomOrCall={(type) => {
                setOffersModalOpen(false);
                if (type) {
                  setReqType(type);
                }
                setActiveTab('request');
              }}
              onAskAiAboutOffer={(title) => {
                setOffersModalOpen(false);
                onOpenAiAdvisor(`Explain what is included in "${title}".`);
              }}
            />
          </div>
        </div>
      )}

      {/* Direct Single Offer Checkout Modal (triggered via Offers page shortcut) */}
      {checkoutOffer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dash-checkout-modal-title"
          onClick={() => {
            setCheckoutOffer(null);
            onClearInitialOffer();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/65 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#111C2D]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E2DC] pb-4 dark:border-slate-800">
              <div>
                <span className="font-mono text-[11px] font-semibold text-[var(--accent-primary)]">
                  COMPLETE OFFER ORDER
                </span>
                <h2
                  id="dash-checkout-modal-title"
                  className="mt-1 font-editorial text-xl font-semibold text-[#0F172A] dark:text-white"
                >
                  {checkoutOffer.title}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close offer checkout"
                onClick={() => {
                  setCheckoutOffer(null);
                  onClearInitialOffer();
                }}
                className="rounded p-1 text-[#64748B] hover:bg-gray-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCheckoutOfferSubmit} className="mt-4 space-y-4">
              {checkoutError && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {checkoutError}
                </p>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={checkoutName}
                    onChange={(e) => setCheckoutName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    WhatsApp Number
                  </label>
                  <input
                    type="text"
                    value={checkoutWhatsapp}
                    onChange={(e) => setCheckoutWhatsapp(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                  Payment / Aid Option
                </label>
                <select
                  value={checkoutPayment}
                  onChange={(e) =>
                    setCheckoutPayment(e.target.value as PaymentMethod)
                  }
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                >
                  {checkoutOffer.priceUsd > 0 && (
                    <>
                      <option value="Card / Payment Link">
                        Card / Payment Link (${checkoutOffer.priceUsd})
                      </option>
                      <option value="Bank Transfer / JazzCash">
                        Bank Transfer / JazzCash (${checkoutOffer.priceUsd})
                      </option>
                    </>
                  )}
                  {(checkoutOffer.feeWaiverAvailable ||
                    checkoutOffer.priceUsd === 0) && (
                    <option value="Scholarship Fee Waiver">
                      Scholarship Fee Waiver ($0 — Financial Need Request)
                    </option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                  Preferred Call / Onboarding Window
                </label>
                <input
                  type="text"
                  value={checkoutSchedule}
                  onChange={(e) => setCheckoutSchedule(e.target.value)}
                  placeholder="Weekdays 6–9 PM PKT"
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                  Academic Goals / Notes
                </label>
                <textarea
                  rows={3}
                  value={checkoutNotes}
                  onChange={(e) => setCheckoutNotes(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
              </div>

              <div className="flex items-center justify-between border-t border-[#E5E2DC] pt-4 dark:border-slate-800">
                <span className="font-mono text-sm font-semibold text-[#0F172A] dark:text-white">
                  Total:{' '}
                  {checkoutPayment === 'Scholarship Fee Waiver' ||
                  checkoutOffer.priceUsd === 0
                    ? '$0 (Fee Waiver)'
                    : `$${checkoutOffer.priceUsd}`}
                </span>
                <button
                  type="submit"
                  disabled={submittingOrder}
                  className="rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
                >
                  {submittingOrder ? 'Confirming...' : 'Confirm Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
