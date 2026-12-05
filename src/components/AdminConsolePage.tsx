import {
  Ban,
  BookOpen,
  Bug,
  Check,
  CheckCircle2,
  ExternalLink,
  Globe,
  Inbox,
  LogIn,
  LogOut,
  Mail,
  MessageCircle,
  Package,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { AUTHORIZED_FOUNDER_EMAILS } from '../firebase';
import { DEFAULT_COUPONS, DEFAULT_COURSES } from '../data/defaultCourses';
import { DEFAULT_OFFERS } from '../data/defaultOffers';
import {
  deleteFounderInquiry,
  fetchFounderInquiries,
  notifyAdminByEmail,
  tryBrowserFormSubmitRelay,
  updateFounderInquiryStatus,
  type InquiryStatus,
  type StoredInquiry,
} from '../services/inquiryService';
import {
  deleteBugReportAdmin,
  deleteCouponAdmin,
  deleteCourseAdmin,
  deleteOfferAdmin,
  fetchAllBugReportsAdmin,
  fetchAllCouponsAdmin,
  fetchAllCoursesAdmin,
  fetchAllCustomersAdmin,
  fetchAllEnrollmentsAdmin,
  fetchAllOfferRequestsAdmin,
  fetchAllOffersAdmin,
  fetchAllOrdersAdmin,
  publishSiteConfigAdmin,
  saveCouponAdmin,
  saveCourseAdmin,
  saveOfferAdmin,
  seedDefaultCouponsAdmin,
  seedDefaultCoursesAdmin,
  seedDefaultOffersAdmin,
  updateBugReportAdmin,
  updateCustomerRestrictionAdmin,
  updateEnrollmentStatusAdmin,
  updateOfferRequestAdmin,
  updateOrderAdmin,
} from '../services/marketplaceService';
import type {
  BugReportRecord,
  BugStatus,
  CourseCategory,
  CourseItem,
  CourseLevel,
  CourseModule,
  CourseResource,
  CustomerProfile,
  EnrollmentRecord,
  EnrollmentStatus,
  FaqItem,
  OfferCategory,
  OfferDeliveryMode,
  OfferItem,
  OfferRequestRecord,
  OfferRequestStatus,
  OrderRecord,
  OrderStatus,
  PageId,
  PortfolioInitiative,
  PromoCoupon,
  ResearchFeatureCard,
  SiteConfig,
} from '../types';
import { validateCourseEditor } from '../utils/commerce';
import { buildWhatsAppHref, validateOfferEditor } from '../utils/validation';

interface AdminConsolePageProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  siteConfig: SiteConfig;
  onUpdateSiteConfig: (updater: (prev: SiteConfig) => SiteConfig) => void;
  onOffersSynced: (offers: OfferItem[]) => void;
  onCoursesSynced: (courses: CourseItem[]) => void;
  onNavigate: (page: PageId) => void;
}

type AdminTab =
  | 'inquiries'
  | 'courses'
  | 'coupons'
  | 'offers'
  | 'orders'
  | 'users'
  | 'bugs'
  | 'cms'
  | 'email';

interface DeliveryStatusInfo {
  emailConfigured: boolean;
  provider: 'resend' | 'smtp' | 'none';
  recipient: string;
  secondaryAdminEmail: string;
}

const EMPTY_OFFER_DRAFT = {
  id: '',
  title: '',
  category: '1-on-1 Coaching' as OfferCategory,
  deliveryMode: '1-on-1 WhatsApp' as OfferDeliveryMode,
  priceUsd: 25,
  billingLabel: 'per session',
  duration: '45 mins',
  badge: '1-on-1 Direct',
  summary: '',
  deliverablesText: '',
  feeWaiverAvailable: true,
  active: true,
  sortOrder: 10,
};

const EMPTY_COURSE_DRAFT = {
  title: '',
  category: 'IELTS' as CourseCategory,
  level: 'All Levels' as CourseLevel,
  priceUsd: 35,
  originalPriceUsd: 59,
  discountLabel: 'Scholar Discount',
  badge: 'AI Mocks Included',
  duration: '4 Weeks Self-Paced',
  summary: '',
  deliverablesText: '',
  targetScoreLabel: 'Band 0.0 – 9.0',
  defaultDurationMinutes: 20,
  feeWaiverAvailable: true,
  active: true,
  sortOrder: 10,
};

function isValidOptionalMeetingUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeDataImageUrl(url: string): boolean {
  return /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(
    url.trim(),
  );
}

export function AdminConsolePage({
  user,
  authReady,
  isAdmin,
  authError,
  onSignIn,
  onSignOut,
  siteConfig,
  onUpdateSiteConfig,
  onOffersSynced,
  onCoursesSynced,
  onNavigate,
}: AdminConsolePageProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('inquiries');
  const [loadingData, setLoadingData] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Admin datasets
  const [inquiries, setInquiries] = useState<StoredInquiry[]>([]);
  const [inquiryFilter, setInquiryFilter] = useState<'all' | InquiryStatus>('all');
  const [copiedInquiryId, setCopiedInquiryId] = useState<string | null>(null);

  // Courses & Syllabus CMS State
  const [adminCourses, setAdminCourses] = useState<CourseItem[]>([]);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseDraft, setCourseDraft] = useState(EMPTY_COURSE_DRAFT);
  const [courseModulesDraft, setCourseModulesDraft] = useState<CourseModule[]>([]);
  const [courseResourcesDraft, setCourseResourcesDraft] = useState<CourseResource[]>([]);
  const [newModTitle, setNewModTitle] = useState('');
  const [newModDuration, setNewModDuration] = useState('Week 1');
  const [newModSummary, setNewModSummary] = useState('');
  const [newModLessons, setNewModLessons] = useState('');
  const [newResGuideTitle, setNewResGuideTitle] = useState('');
  const [newResGuideFormat, setNewResGuideFormat] =
    useState<CourseResource['format']>('PDF Guide');
  const [newResGuideSummary, setNewResGuideSummary] = useState('');
  const [newResGuideMd, setNewResGuideMd] = useState('');
  const [courseFormError, setCourseFormError] = useState<string | null>(null);
  const [savingCourse, setSavingCourse] = useState(false);

  // Coupons & Enrollments State
  const [coupons, setCoupons] = useState<PromoCoupon[]>([]);
  const [couponCode, setCouponCode] = useState('');
  const [couponPercent, setCouponPercent] = useState(20);
  const [couponAppliesTo, setCouponAppliesTo] =
    useState<PromoCoupon['appliesTo']>('All');
  const [couponDesc, setCouponDesc] = useState('');
  const [savingCoupon, setSavingCoupon] = useState(false);

  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [enrStatusDraft, setEnrStatusDraft] = useState<
    Record<string, EnrollmentStatus>
  >({});
  const [enrNoteDraft, setEnrNoteDraft] = useState<Record<string, string>>({});

  // Offers State
  const [adminOffers, setAdminOffers] = useState<OfferItem[]>([]);
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const [offerDraft, setOfferDraft] = useState(EMPTY_OFFER_DRAFT);
  const [offerFormError, setOfferFormError] = useState<string | null>(null);
  const [savingOffer, setSavingOffer] = useState(false);

  // Orders & 1:1 Requests
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [orderNotesDraft, setOrderNotesDraft] = useState<Record<string, string>>({});
  const [orderStatusDraft, setOrderStatusDraft] = useState<Record<string, OrderStatus>>({});

  const [requests, setRequests] = useState<OfferRequestRecord[]>([]);
  const [reqResponseDraft, setReqResponseDraft] = useState<Record<string, string>>({});
  const [reqMeetingDraft, setReqMeetingDraft] = useState<Record<string, string>>({});
  const [reqStatusDraft, setReqStatusDraft] = useState<Record<string, OfferRequestStatus>>({});

  // Users Directory
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [userSearch, setUserSearch] = useState('');

  // Bug Tracker
  const [bugReports, setBugReports] = useState<BugReportRecord[]>([]);
  const [bugFilter, setBugFilter] = useState<'All' | BugStatus>('All');
  const [bugStatusDraft, setBugStatusDraft] = useState<Record<string, BugStatus>>({});
  const [bugNotesDraft, setBugNotesDraft] = useState<Record<string, string>>({});
  const [lightboxShotUrl, setLightboxShotUrl] = useState<string | null>(null);

  // CMS Publish State
  const [publishingCms, setPublishingCms] = useState(false);

  // Quick Add Forms for CMS (Research, Portfolio, FAQs)
  const [newResTitle, setNewResTitle] = useState('');
  const [newResStatus, setNewResStatus] = useState('In Progress');
  const [newResDesc, setNewResDesc] = useState('');

  const [newPortTitle, setNewPortTitle] = useState('');
  const [newPortCategory, setNewPortCategory] =
    useState<PortfolioInitiative['category']>('Leadership');
  const [newPortPeriod, setNewPortPeriod] = useState('2025 – Present');
  const [newPortOrg, setNewPortOrg] = useState('Sufyan Nova Enterprises');
  const [newPortMetric, setNewPortMetric] = useState('');
  const [newPortSummary, setNewPortSummary] = useState('');

  const [newFaqQuestion, setNewFaqQuestion] = useState('');
  const [newFaqCategory, setNewFaqCategory] = useState('General');
  const [newFaqAnswer, setNewFaqAnswer] = useState('');

  // Email Delivery Diagnostics State
  const [deliveryStatus, setDeliveryStatus] = useState<DeliveryStatusInfo | null>(null);
  const [testingEmailTarget, setTestingEmailTarget] = useState<string | null>(null);
  const [emailTestResult, setEmailTestResult] = useState<string | null>(null);

  const loadAllAdminData = useCallback(async () => {
    if (!isAdmin) {
      return;
    }
    setLoadingData(true);
    setErrorBanner(null);

    try {
      const [
        inqList,
        courseList,
        couponList,
        enrList,
        offerList,
        orderList,
        reqList,
        custList,
        bugList,
      ] = await Promise.all([
        fetchFounderInquiries(),
        fetchAllCoursesAdmin(),
        fetchAllCouponsAdmin(),
        fetchAllEnrollmentsAdmin(),
        fetchAllOffersAdmin(),
        fetchAllOrdersAdmin(),
        fetchAllOfferRequestsAdmin(),
        fetchAllCustomersAdmin(),
        fetchAllBugReportsAdmin(),
      ]);

      setInquiries(inqList);
      setAdminCourses(courseList);
      if (courseList.length > 0) {
        onCoursesSynced(courseList.filter((c) => c.active));
      }

      setCoupons(couponList);
      setEnrollments(enrList);
      const nextEnrStatus: Record<string, EnrollmentStatus> = {};
      const nextEnrNotes: Record<string, string> = {};
      for (const enr of enrList) {
        nextEnrStatus[enr.id] = enr.status;
        nextEnrNotes[enr.id] = enr.receiptNote || '';
      }
      setEnrStatusDraft(nextEnrStatus);
      setEnrNoteDraft(nextEnrNotes);

      setAdminOffers(offerList);
      if (offerList.length > 0) {
        onOffersSynced(offerList.filter((o) => o.active));
      }

      setOrders(orderList);
      const nextOrderNotes: Record<string, string> = {};
      const nextOrderStatus: Record<string, OrderStatus> = {};
      for (const ord of orderList) {
        nextOrderNotes[ord.id] = ord.adminNotes || '';
        nextOrderStatus[ord.id] = ord.status;
      }
      setOrderNotesDraft(nextOrderNotes);
      setOrderStatusDraft(nextOrderStatus);

      setRequests(reqList);
      const nextReqResp: Record<string, string> = {};
      const nextReqLink: Record<string, string> = {};
      const nextReqStatus: Record<string, OfferRequestStatus> = {};
      for (const req of reqList) {
        nextReqResp[req.id] = req.adminResponse || '';
        nextReqLink[req.id] = req.meetingLink || '';
        nextReqStatus[req.id] = req.status;
      }
      setReqResponseDraft(nextReqResp);
      setReqMeetingDraft(nextReqLink);
      setReqStatusDraft(nextReqStatus);

      setCustomers(custList);
      setBugReports(bugList);
      const nextBugStatus: Record<string, BugStatus> = {};
      const nextBugNotes: Record<string, string> = {};
      for (const bug of bugList) {
        nextBugStatus[bug.id] = bug.status;
        nextBugNotes[bug.id] = bug.adminNotes || '';
      }
      setBugStatusDraft(nextBugStatus);
      setBugNotesDraft(nextBugNotes);

      const statusRes = await fetch('/api/inquiries/delivery-status').catch(() => null);
      if (statusRes && statusRes.ok) {
        const parsed = (await statusRes.json()) as DeliveryStatusInfo;
        setDeliveryStatus(parsed);
      }
    } catch {
      setErrorBanner('Some admin records could not be loaded. Refresh to retry.');
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin, onOffersSynced, onCoursesSynced]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAllAdminData();
    } else {
      setInquiries([]);
      setAdminCourses([]);
      setCoupons([]);
      setEnrollments([]);
      setOrders([]);
      setRequests([]);
      setAdminOffers([]);
      setCustomers([]);
      setBugReports([]);
    }
  }, [authReady, isAdmin, loadAllAdminData]);

  const filteredInquiries = useMemo(() => {
    if (inquiryFilter === 'all') {
      return inquiries;
    }
    return inquiries.filter((i) => i.status === inquiryFilter);
  }, [inquiries, inquiryFilter]);

  const filteredCustomers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) {
      return customers;
    }
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.countryCity.toLowerCase().includes(q) ||
        c.educationLevel.toLowerCase().includes(q),
    );
  }, [customers, userSearch]);

  const filteredBugs = useMemo(() => {
    if (bugFilter === 'All') {
      return bugReports;
    }
    return bugReports.filter((b) => b.status === bugFilter);
  }, [bugReports, bugFilter]);

  const enrollmentsByUid = useMemo(() => {
    const counts = new Map<string, number>();
    for (const enr of enrollments) {
      counts.set(enr.customerUid, (counts.get(enr.customerUid) ?? 0) + 1);
    }
    return counts;
  }, [enrollments]);

  // Courses CRUD handlers
  const handleStartEditCourse = (course: CourseItem) => {
    setEditingCourseId(course.id);
    setCourseFormError(null);
    setCourseDraft({
      title: course.title,
      category: course.category,
      level: course.level,
      priceUsd: course.priceUsd,
      originalPriceUsd: course.originalPriceUsd,
      discountLabel: course.discountLabel,
      badge: course.badge,
      duration: course.duration,
      summary: course.summary,
      deliverablesText: course.deliverables.join('\n'),
      targetScoreLabel: course.mockExamConfig.targetScoreLabel,
      defaultDurationMinutes: course.mockExamConfig.defaultDurationMinutes,
      feeWaiverAvailable: course.feeWaiverAvailable,
      active: course.active,
      sortOrder: course.sortOrder,
    });
    setCourseModulesDraft(course.syllabusModules);
    setCourseResourcesDraft(course.resources);
  };

  const handleResetCourseDraft = () => {
    setEditingCourseId(null);
    setCourseFormError(null);
    setCourseDraft({
      ...EMPTY_COURSE_DRAFT,
      sortOrder: adminCourses.length + 1,
    });
    setCourseModulesDraft([]);
    setCourseResourcesDraft([]);
  };

  const handleAddModuleDraft = () => {
    if (!newModTitle.trim()) {
      return;
    }
    const lessons = newModLessons
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    setCourseModulesDraft((prev) => [
      ...prev,
      {
        id: `mod-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title: newModTitle.trim(),
        duration: newModDuration.trim() || 'Week 1',
        summary: newModSummary.trim() || 'Structured module lessons.',
        lessons: lessons.length > 0 ? lessons : ['Core Lesson 1.1'],
      },
    ]);
    setNewModTitle('');
    setNewModSummary('');
    setNewModLessons('');
  };

  const handleAddResourceDraft = () => {
    if (!newResGuideTitle.trim() || !newResGuideMd.trim()) {
      return;
    }
    setCourseResourcesDraft((prev) => [
      ...prev,
      {
        id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title: newResGuideTitle.trim(),
        format: newResGuideFormat,
        summary: newResGuideSummary.trim() || 'Downloadable Study Guide',
        contentMarkdown: newResGuideMd.trim(),
      },
    ]);
    setNewResGuideTitle('');
    setNewResGuideSummary('');
    setNewResGuideMd('');
  };

  const handleSaveCourseSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateCourseEditor({
      title: courseDraft.title,
      category: courseDraft.category,
      level: courseDraft.level,
      priceUsd: Number(courseDraft.priceUsd),
      originalPriceUsd: Number(courseDraft.originalPriceUsd),
      discountLabel: courseDraft.discountLabel,
      badge: courseDraft.badge,
      duration: courseDraft.duration,
      summary: courseDraft.summary,
      deliverablesText: courseDraft.deliverablesText,
    });

    if (!validation.isValid) {
      setCourseFormError(validation.error || 'Verify course details.');
      return;
    }

    setCourseFormError(null);
    setSavingCourse(true);
    try {
      const isNew = !editingCourseId;
      const courseId =
        editingCourseId ||
        `course-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const existing = adminCourses.find((c) => c.id === courseId);
      const modulesToSave =
        courseModulesDraft.length > 0
          ? courseModulesDraft
          : [
              {
                id: `${courseId}-m1`,
                title: 'Module 1: Core Foundations',
                duration: 'Week 1',
                summary: courseDraft.summary.trim().slice(0, 140),
                lessons: ['1.1 Diagnostic Assessment & Strategy'],
              },
            ];

      const savedCourse: CourseItem = {
        id: courseId,
        title: courseDraft.title.trim(),
        category: courseDraft.category,
        level: courseDraft.level,
        priceUsd: Number(courseDraft.priceUsd),
        originalPriceUsd: Number(courseDraft.originalPriceUsd),
        discountLabel: courseDraft.discountLabel.trim(),
        badge: courseDraft.badge.trim(),
        duration: courseDraft.duration.trim(),
        summary: courseDraft.summary.trim(),
        deliverables: validation.deliverables,
        syllabusModules: modulesToSave,
        resources: courseResourcesDraft,
        mockExamConfig: {
          enabled: true,
          examType: courseDraft.category,
          defaultDurationMinutes:
            Number(courseDraft.defaultDurationMinutes) || 20,
          targetScoreLabel: courseDraft.targetScoreLabel.trim() || 'Score / 100',
        },
        feeWaiverAvailable: courseDraft.feeWaiverAvailable,
        active: courseDraft.active,
        sortOrder: Number(courseDraft.sortOrder) || 0,
        createdAt: existing?.createdAt,
      };

      await saveCourseAdmin(savedCourse, isNew);
      const next = isNew
        ? [...adminCourses, savedCourse]
        : adminCourses.map((c) => (c.id === courseId ? savedCourse : c));
      next.sort((a, b) => a.sortOrder - b.sortOrder);
      setAdminCourses(next);
      onCoursesSynced(next.filter((c) => c.active));
      setSuccessBanner(
        isNew
          ? `Course "${savedCourse.title}" published live.`
          : `Course "${savedCourse.title}" updated.`,
      );
      handleResetCourseDraft();
    } catch {
      setCourseFormError('Failed to save course to Firestore.');
    } finally {
      setSavingCourse(false);
    }
  };

  const handleSeedDefaultCourses = async () => {
    setSavingCourse(true);
    try {
      await seedDefaultCoursesAdmin(DEFAULT_COURSES);
      const next = await fetchAllCoursesAdmin();
      setAdminCourses(next);
      onCoursesSynced(next.filter((c) => c.active));
      setSuccessBanner('5 starter courses synced to Firestore for editing.');
    } catch {
      setErrorBanner('Could not load starter courses into Firestore.');
    } finally {
      setSavingCourse(false);
    }
  };

  const handleToggleCourseActive = async (course: CourseItem) => {
    const toggled: CourseItem = { ...course, active: !course.active };
    try {
      await saveCourseAdmin(toggled, false);
      const next = adminCourses.map((c) => (c.id === course.id ? toggled : c));
      setAdminCourses(next);
      onCoursesSynced(next.filter((c) => c.active));
    } catch {
      setErrorBanner('Could not toggle course visibility.');
    }
  };

  const handleDeleteCourse = async (course: CourseItem) => {
    try {
      await deleteCourseAdmin(course.id);
      const next = adminCourses.filter((c) => c.id !== course.id);
      setAdminCourses(next);
      onCoursesSynced(next.filter((c) => c.active));
      if (editingCourseId === course.id) {
        handleResetCourseDraft();
      }
      setSuccessBanner(`Deleted course "${course.title}".`);
    } catch {
      setErrorBanner('Could not delete course.');
    }
  };

  // Coupons & Enrollments handlers
  const handleSaveCoupon = async (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = couponCode.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,32}$/.test(cleanCode)) {
      setErrorBanner('Coupon code must be 3–32 uppercase letters/numbers.');
      return;
    }
    setSavingCoupon(true);
    try {
      const nextCoupon: PromoCoupon = {
        code: cleanCode,
        discountPercent: Math.max(1, Math.min(100, Number(couponPercent) || 15)),
        description: couponDesc.trim() || `${couponPercent}% Scholarship Discount`,
        appliesTo: couponAppliesTo,
        active: true,
      };
      await saveCouponAdmin(nextCoupon, true);
      const updated = await fetchAllCouponsAdmin();
      setCoupons(updated);
      setCouponCode('');
      setCouponDesc('');
      setSuccessBanner(`Promo coupon ${cleanCode} published.`);
    } catch {
      setErrorBanner('Could not save promo coupon.');
    } finally {
      setSavingCoupon(false);
    }
  };

  const handleSeedDefaultCoupons = async () => {
    setSavingCoupon(true);
    try {
      await seedDefaultCouponsAdmin(DEFAULT_COUPONS);
      const updated = await fetchAllCouponsAdmin();
      setCoupons(updated);
      setSuccessBanner('Starter coupons (NOVA25, SCHOLAR50) synced.');
    } catch {
      setErrorBanner('Could not seed starter coupons.');
    } finally {
      setSavingCoupon(false);
    }
  };

  const handleToggleCouponActive = async (coupon: PromoCoupon) => {
    const toggled = { ...coupon, active: !coupon.active };
    try {
      await saveCouponAdmin(toggled, false);
      setCoupons((prev) =>
        prev.map((c) => (c.code === coupon.code ? toggled : c)),
      );
    } catch {
      setErrorBanner('Could not update coupon status.');
    }
  };

  const handleDeleteCoupon = async (code: string) => {
    try {
      await deleteCouponAdmin(code);
      setCoupons((prev) => prev.filter((c) => c.code !== code));
      setSuccessBanner(`Deleted coupon ${code}.`);
    } catch {
      setErrorBanner('Could not delete coupon.');
    }
  };

  const handleSaveEnrollmentStatus = async (enrollmentId: string) => {
    const status = enrStatusDraft[enrollmentId] || 'active';
    const note = enrNoteDraft[enrollmentId] || '';
    try {
      await updateEnrollmentStatusAdmin(enrollmentId, status, note);
      setEnrollments((prev) =>
        prev.map((e) =>
          e.id === enrollmentId ? { ...e, status, receiptNote: note } : e,
        ),
      );
      setSuccessBanner(`Enrollment ${enrollmentId} set to "${status}".`);
    } catch {
      setErrorBanner(`Could not update enrollment ${enrollmentId}.`);
    }
  };

  // Users Directory Restriction handler
  const handleToggleUserRestriction = async (cust: CustomerProfile) => {
    if (cust.uid === user?.uid) {
      setErrorBanner('You cannot restrict your own administrator account.');
      return;
    }
    const nextRestricted = !cust.restricted;
    try {
      await updateCustomerRestrictionAdmin(cust.uid, nextRestricted);
      setCustomers((prev) =>
        prev.map((c) =>
          c.uid === cust.uid ? { ...c, restricted: nextRestricted } : c,
        ),
      );
      setSuccessBanner(
        `${cust.name} (${cust.email}) ${nextRestricted ? 'restricted' : 'restored'}.`,
      );
    } catch {
      setErrorBanner('Could not update user access status.');
    }
  };

  // Bug Tracker handlers
  const handleSaveBugUpdate = async (bugId: string) => {
    const status = bugStatusDraft[bugId] || 'In Progress';
    const notes = bugNotesDraft[bugId] || '';
    try {
      await updateBugReportAdmin(bugId, status, notes);
      setBugReports((prev) =>
        prev.map((b) =>
          b.id === bugId ? { ...b, status, adminNotes: notes } : b,
        ),
      );
      setSuccessBanner(`Bug report ${bugId} updated to "${status}".`);
    } catch {
      setErrorBanner(`Could not update bug report ${bugId}.`);
    }
  };

  const handleDeleteBug = async (bugId: string) => {
    try {
      await deleteBugReportAdmin(bugId);
      setBugReports((prev) => prev.filter((b) => b.id !== bugId));
      setSuccessBanner(`Deleted bug report ${bugId}.`);
    } catch {
      setErrorBanner(`Could not delete bug report ${bugId}.`);
    }
  };

  const handleInquiryStatus = async (id: string, status: InquiryStatus) => {
    setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
    try {
      await updateFounderInquiryStatus(id, status);
    } catch {
      void loadAllAdminData();
    }
  };

  const handleInquiryDelete = async (id: string) => {
    setInquiries((prev) => prev.filter((i) => i.id !== id));
    try {
      await deleteFounderInquiry(id);
    } catch {
      void loadAllAdminData();
    }
  };

  const handleCopyInquiryEmail = async (id: string, email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedInquiryId(id);
      setTimeout(() => setCopiedInquiryId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleStartEditOffer = (offer: OfferItem) => {
    setEditingOfferId(offer.id);
    setOfferFormError(null);
    setOfferDraft({
      id: offer.id,
      title: offer.title,
      category: offer.category,
      deliveryMode: offer.deliveryMode,
      priceUsd: offer.priceUsd,
      billingLabel: offer.billingLabel,
      duration: offer.duration,
      badge: offer.badge,
      summary: offer.summary,
      deliverablesText: offer.deliverables.join('\n'),
      feeWaiverAvailable: offer.feeWaiverAvailable,
      active: offer.active,
      sortOrder: offer.sortOrder,
    });
  };

  const handleResetOfferDraft = () => {
    setEditingOfferId(null);
    setOfferFormError(null);
    setOfferDraft({
      ...EMPTY_OFFER_DRAFT,
      sortOrder: adminOffers.length + 1,
    });
  };

  const handleSaveOfferSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateOfferEditor({
      title: offerDraft.title,
      category: offerDraft.category,
      deliveryMode: offerDraft.deliveryMode,
      priceUsd: Number(offerDraft.priceUsd),
      billingLabel: offerDraft.billingLabel,
      duration: offerDraft.duration,
      badge: offerDraft.badge,
      summary: offerDraft.summary,
      deliverablesText: offerDraft.deliverablesText,
    });

    if (!validation.isValid) {
      setOfferFormError(validation.error || 'Please check offer fields.');
      return;
    }

    setOfferFormError(null);
    setSavingOffer(true);
    try {
      const isNew = !editingOfferId;
      const offerId =
        editingOfferId ||
        `offer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const existing = adminOffers.find((o) => o.id === offerId);

      const savedItem: OfferItem = {
        id: offerId,
        title: offerDraft.title.trim(),
        category: offerDraft.category,
        deliveryMode: offerDraft.deliveryMode,
        priceUsd: Number(offerDraft.priceUsd),
        billingLabel: offerDraft.billingLabel.trim(),
        duration: offerDraft.duration.trim(),
        badge: offerDraft.badge.trim(),
        summary: offerDraft.summary.trim(),
        deliverables: validation.deliverables,
        feeWaiverAvailable: offerDraft.feeWaiverAvailable,
        active: offerDraft.active,
        sortOrder: Number(offerDraft.sortOrder) || 0,
        createdAt: existing?.createdAt,
      };

      await saveOfferAdmin(savedItem, isNew);
      const updatedOffers = isNew
        ? [...adminOffers, savedItem]
        : adminOffers.map((o) => (o.id === offerId ? savedItem : o));
      updatedOffers.sort((a, b) => a.sortOrder - b.sortOrder);

      setAdminOffers(updatedOffers);
      onOffersSynced(updatedOffers.filter((o) => o.active));
      setSuccessBanner(
        isNew
          ? `Offer "${savedItem.title}" added and published live.`
          : `Offer "${savedItem.title}" updated live.`,
      );
      handleResetOfferDraft();
    } catch {
      setOfferFormError('Could not save offer to database.');
    } finally {
      setSavingOffer(false);
    }
  };

  const handleDeleteOffer = async (offer: OfferItem) => {
    try {
      await deleteOfferAdmin(offer.id);
      const next = adminOffers.filter((o) => o.id !== offer.id);
      setAdminOffers(next);
      onOffersSynced(next.filter((o) => o.active));
      if (editingOfferId === offer.id) {
        handleResetOfferDraft();
      }
      setSuccessBanner(`Deleted offer "${offer.title}".`);
    } catch {
      setErrorBanner('Failed to delete offer.');
    }
  };

  const handleToggleOfferActive = async (offer: OfferItem) => {
    const toggled: OfferItem = { ...offer, active: !offer.active };
    try {
      await saveOfferAdmin(toggled, false);
      const next = adminOffers.map((o) => (o.id === offer.id ? toggled : o));
      setAdminOffers(next);
      onOffersSynced(next.filter((o) => o.active));
    } catch {
      setErrorBanner('Could not toggle offer visibility.');
    }
  };

  const handleSeedDefaultOffers = async () => {
    setSavingOffer(true);
    try {
      await seedDefaultOffersAdmin(DEFAULT_OFFERS);
      const next = await fetchAllOffersAdmin();
      setAdminOffers(next);
      onOffersSynced(next.filter((o) => o.active));
      setSuccessBanner('Starter offers synced to Firestore for live editing.');
    } catch {
      setErrorBanner('Could not sync starter offers.');
    } finally {
      setSavingOffer(false);
    }
  };

  const handleSaveOrderUpdate = async (orderId: string) => {
    const nextStatus = orderStatusDraft[orderId] || 'confirmed';
    const nextNotes = orderNotesDraft[orderId] || '';
    try {
      await updateOrderAdmin(orderId, nextStatus, nextNotes);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, status: nextStatus, adminNotes: nextNotes } : o,
        ),
      );
      setSuccessBanner(`Updated order ${orderId}.`);
    } catch {
      setErrorBanner(`Failed to update order ${orderId}.`);
    }
  };

  const handleSaveRequestUpdate = async (requestId: string) => {
    const nextStatus = reqStatusDraft[requestId] || 'approved';
    const nextResp = reqResponseDraft[requestId] || '';
    const nextLink = reqMeetingDraft[requestId] || '';

    if (!isValidOptionalMeetingUrl(nextLink)) {
      setErrorBanner('Meeting link must start with https:// or http:// (or leave blank).');
      return;
    }

    try {
      await updateOfferRequestAdmin(requestId, nextStatus, nextResp, nextLink);
      setRequests((prev) =>
        prev.map((r) =>
          r.id === requestId
            ? {
                ...r,
                status: nextStatus,
                adminResponse: nextResp,
                meetingLink: nextLink,
              }
            : r,
        ),
      );
      setSuccessBanner(`Updated 1-on-1 request ${requestId}.`);
    } catch {
      setErrorBanner(`Failed to update request ${requestId}.`);
    }
  };

  const handlePublishSiteConfig = async () => {
    if (!user?.email) {
      return;
    }
    setPublishingCms(true);
    setErrorBanner(null);
    try {
      await publishSiteConfigAdmin(siteConfig, user.email);
      setSuccessBanner(
        'Website information, research cards, portfolio initiatives, WhatsApp number, and FAQs are now published live for all visitors.',
      );
    } catch {
      setErrorBanner('Could not publish live site configuration to Firestore.');
    } finally {
      setPublishingCms(false);
    }
  };

  const handleAddResearchCard = (e: FormEvent) => {
    e.preventDefault();
    if (!newResTitle.trim() || !newResDesc.trim()) {
      return;
    }
    const nextCard: ResearchFeatureCard = {
      id: `res-card-${Date.now()}`,
      title: newResTitle.trim(),
      status: newResStatus.trim() || 'In Progress',
      description: newResDesc.trim(),
    };
    onUpdateSiteConfig((prev) => ({
      ...prev,
      researchSection: {
        ...prev.researchSection,
        cards: [...prev.researchSection.cards, nextCard],
      },
    }));
    setNewResTitle('');
    setNewResDesc('');
  };

  const handleRemoveResearchCard = (cardId: string) => {
    onUpdateSiteConfig((prev) => ({
      ...prev,
      researchSection: {
        ...prev.researchSection,
        cards: prev.researchSection.cards.filter((c) => c.id !== cardId),
      },
    }));
  };

  const handleAddPortfolioInitiative = (e: FormEvent) => {
    e.preventDefault();
    if (!newPortTitle.trim() || !newPortSummary.trim()) {
      return;
    }
    const nextItem: PortfolioInitiative = {
      id: `port-${Date.now()}`,
      title: newPortTitle.trim(),
      category: newPortCategory,
      period: newPortPeriod.trim() || '2025 – Present',
      organization: newPortOrg.trim() || 'Sufyan Nova Enterprises',
      impactMetric: newPortMetric.trim() || 'Active Initiative',
      summary: newPortSummary.trim(),
      outcomes: [newPortSummary.trim()],
    };
    onUpdateSiteConfig((prev) => ({
      ...prev,
      portfolioInitiatives: [nextItem, ...prev.portfolioInitiatives],
    }));
    setNewPortTitle('');
    setNewPortMetric('');
    setNewPortSummary('');
  };

  const handleRemovePortfolioInitiative = (id: string) => {
    onUpdateSiteConfig((prev) => ({
      ...prev,
      portfolioInitiatives: prev.portfolioInitiatives.filter((p) => p.id !== id),
    }));
  };

  const handleAddFaq = (e: FormEvent) => {
    e.preventDefault();
    if (!newFaqQuestion.trim() || !newFaqAnswer.trim()) {
      return;
    }
    const nextFaq: FaqItem = {
      id: `faq-${Date.now()}`,
      question: newFaqQuestion.trim(),
      category: newFaqCategory.trim() || 'General',
      answer: newFaqAnswer.trim(),
    };
    onUpdateSiteConfig((prev) => ({
      ...prev,
      faqs: [...(prev.faqs ?? []), nextFaq],
    }));
    setNewFaqQuestion('');
    setNewFaqAnswer('');
  };

  const handleRemoveFaq = (id: string) => {
    onUpdateSiteConfig((prev) => ({
      ...prev,
      faqs: (prev.faqs ?? []).filter((f) => f.id !== id),
    }));
  };

  const handleSendTestEmail = async (targetEmail: string) => {
    setTestingEmailTarget(targetEmail);
    setEmailTestResult(null);
    const testId = `TEST-${Date.now()}`;
    const today = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    try {
      const serverResult = await notifyAdminByEmail({
        id: testId,
        name: 'Sufyan Khan (Admin Test)',
        email: targetEmail,
        track: 'Admin Delivery Test',
        message: `This is an email delivery & activation test triggered from the Sufyan Nova Admin Console to ${targetEmail}.`,
        submittedAt: today,
        recipientEmail: targetEmail,
      });

      const relayDirect = await tryBrowserFormSubmitRelay(targetEmail, {
        id: testId,
        name: 'Sufyan Khan (Admin Test)',
        email: targetEmail,
        track: 'Admin Delivery Test',
        message: `Test alert sent to ${targetEmail} from Sufyan Nova Admin Console.`,
        submittedAt: today,
      });

      if (serverResult.emailDelivered || relayDirect.delivered) {
        setEmailTestResult(
          `Test email delivered to ${targetEmail}. Check your Inbox (and Updates/Spam folder).`,
        );
      } else if (
        serverResult.emailActivationPending ||
        relayDirect.activationPending
      ) {
        setEmailTestResult(
          `FormSubmit sent a one-time "Activate Form" email to ${targetEmail}. Open ${targetEmail} (Inbox & Spam) and click the activation link once to unlock instant email notifications.`,
        );
      } else {
        setEmailTestResult(
          `Server email provider is not yet configured (${serverResult.deliveryReason || relayDirect.reason || 'no SMTP/Resend'}). Add SMTP_USER + SMTP_PASS or RESEND_API_KEY in AI Studio Secrets for guaranteed server-side Gmail delivery.`,
        );
      }
    } finally {
      setTestingEmailTarget(null);
    }
  };

  // ============================================================================
  // STRICT AUTHENTICATION GATES
  // ============================================================================

  if (!authReady) {
    return (
      <div className="py-20 text-center text-sm text-[#64748B] dark:text-slate-400">
        Verifying administrator identity...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg py-16">
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-[#111C2D]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-4 font-mono text-xs font-medium uppercase tracking-wider text-[var(--accent-primary)]">
            RESTRICTED FOUNDER ADMINISTRATION
          </p>
          <h1 className="mt-2 font-editorial text-2xl font-semibold text-[#0F172A] dark:text-white">
            Founder Sign-In Required
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
            This administration console is strictly locked to the verified founder email addresses ({AUTHORIZED_FOUNDER_EMAILS.join(' or ')}). Students should use the Student Dashboard instead.
          </p>

          {authError && (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
            >
              {authError}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Sign in with Founder Google Account</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="inline-flex items-center justify-center rounded-lg border border-[#E5E2DC] px-4 py-2.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F8F7F4] dark:border-slate-700 dark:text-slate-100"
            >
              Go to Student Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg py-16">
        <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm dark:border-red-900/50 dark:bg-[#111C2D]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-editorial text-2xl font-semibold text-[#0F172A] dark:text-white">
            Administrator Access Restricted
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
            Signed in as <span className="font-mono text-xs font-semibold">{user.email}</span>. Only Sufyan Khan&apos;s authorized founder email may read inquiries, manage offers, or modify site content.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
            >
              Open Student Dashboard
            </button>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="rounded-lg border border-[#E5E2DC] px-4 py-2.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F8F7F4] dark:border-slate-700 dark:text-slate-100"
            >
              Switch Google Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // AUTHORIZED FOUNDER ADMIN CONSOLE
  // ============================================================================

  return (
    <div className="space-y-8 pb-16">
      <section className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-[#111C2D]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-semibold text-[var(--accent-primary)]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>FOUNDER ADMINISTRATION CONSOLE</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#64748B] dark:text-slate-400">
                {user.email}
              </span>
            </div>
            <h1 className="mt-2 font-editorial text-2xl font-semibold text-[#0F172A] sm:text-3xl dark:text-white">
              Sufyan Nova Command Center
            </h1>
            <p className="mt-1 text-sm text-[#475569] dark:text-slate-300">
              Private workspace exclusive to your verified email—manage student inquiries, publish offers, schedule 1-on-1 WhatsApp/video sessions, and push live portfolio or site updates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadAllAdminData()}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-gray-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh Data</span>
            </button>

            <button
              type="button"
              onClick={() => void handlePublishSiteConfig()}
              disabled={publishingCms}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{publishingCms ? 'Publishing...' : 'Publish Site Live'}</span>
            </button>

            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] px-3.5 py-2 text-xs font-medium text-[#475569] hover:bg-[#F8F7F4] dark:border-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Admin Tabs */}
        <div
          role="tablist"
          aria-label="Admin management tabs"
          className="mt-6 flex flex-wrap items-center gap-1.5 border-t border-[#E5E2DC] pt-5 dark:border-slate-800"
        >
          {(
            [
              {
                id: 'inquiries',
                label: `Inquiries (${inquiries.length})`,
                icon: Inbox,
              },
              {
                id: 'courses',
                label: `Courses & Syllabus (${adminCourses.length})`,
                icon: BookOpen,
              },
              {
                id: 'coupons',
                label: `Coupons & Enrollments (${enrollments.length})`,
                icon: Tag,
              },
              {
                id: 'offers',
                label: `Offers (${adminOffers.length})`,
                icon: ShoppingBag,
              },
              {
                id: 'orders',
                label: `Orders & 1:1s (${orders.length + requests.length})`,
                icon: Package,
              },
              {
                id: 'users',
                label: `Users (${customers.length})`,
                icon: Users,
              },
              {
                id: 'bugs',
                label: `Bug Tracker (${bugReports.filter((b) => b.status !== 'Resolved').length})`,
                icon: Bug,
              },
              {
                id: 'cms',
                label: 'Site Info & Portfolio CMS',
                icon: Globe,
              },
              {
                id: 'email',
                label: 'Email & WhatsApp',
                icon: Mail,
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
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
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

      {successBanner && (
        <div
          role="status"
          className="flex items-center justify-between gap-4 rounded-xl border border-emerald-300 bg-emerald-50 px-5 py-3.5 text-xs font-medium text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessBanner(null)}
            className="font-mono text-[11px] underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {errorBanner && (
        <div
          role="alert"
          className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-5 py-3.5 text-xs font-medium text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
        >
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="font-mono text-[11px] underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: INQUIRIES INBOX */}
      {activeTab === 'inquiries' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E5E2DC] bg-white p-1 dark:border-slate-800 dark:bg-[#111C2D]">
              {(['all', 'new', 'reviewed', 'replied'] as const).map((status) => {
                const active = inquiryFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setInquiryFilter(status)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
                      active
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-400'
                    }`}
                  >
                    {status}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredInquiries.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-10 text-center text-sm text-[#64748B] dark:border-slate-800 dark:bg-[#111C2D] dark:text-slate-400">
              No inquiries in this view yet.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredInquiries.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#111C2D]"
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
                      <h2 className="mt-1.5 font-editorial text-lg font-semibold text-[#0F172A] dark:text-white">
                        {item.name}
                      </h2>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-[#475569] dark:text-slate-300">
                        <span className="font-mono">{item.email}</span>
                        <button
                          type="button"
                          onClick={() => void handleCopyInquiryEmail(item.id, item.email)}
                          className="inline-flex items-center gap-1 rounded border border-[#E5E2DC] px-1.5 py-0.5 text-[11px] hover:bg-[#F8F7F4] dark:border-slate-700"
                        >
                          {copiedInquiryId === item.id ? (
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
                          void handleInquiryStatus(
                            item.id,
                            e.target.value as InquiryStatus,
                          )
                        }
                        className="rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-2.5 py-1.5 text-xs font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        <option value="new">New</option>
                        <option value="reviewed">Reviewed</option>
                        <option value="replied">Replied</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => void handleInquiryDelete(item.id)}
                        aria-label={`Delete inquiry from ${item.name}`}
                        className="rounded-lg border border-[#E5E2DC] p-1.5 text-[#64748B] hover:border-red-300 hover:text-red-600 dark:border-slate-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 whitespace-pre-wrap border-t border-[#E5E2DC] pt-3 text-sm leading-relaxed text-[#334155] dark:border-slate-800 dark:text-slate-300">
                    {item.message}
                  </p>

                  <div className="mt-4 flex justify-end">
                    <a
                      href={`mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(`Re: ${item.track} — Sufyan Nova Enterprises`)}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reply via Email</span>
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB: COURSES & SYLLABUS MANAGER */}
      {activeTab === 'courses' && (
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <form
              onSubmit={handleSaveCourseSubmit}
              className="space-y-4 rounded-2xl border border-[#E5E2DC] bg-white p-6 dark:border-slate-800 dark:bg-[#111C2D]"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
                  {editingCourseId ? 'Edit Course & Vault' : 'Add New Prep Course'}
                </h2>
                {editingCourseId && (
                  <button
                    type="button"
                    onClick={handleResetCourseDraft}
                    className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    + New Course Instead
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                  Course Title
                </label>
                <input
                  type="text"
                  value={courseDraft.title}
                  onChange={(e) =>
                    setCourseDraft({ ...courseDraft, title: e.target.value })
                  }
                  placeholder="e.g. IELTS Academic Band 8+ Intensive"
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Category
                  </label>
                  <select
                    value={courseDraft.category}
                    onChange={(e) =>
                      setCourseDraft({
                        ...courseDraft,
                        category: e.target.value as CourseCategory,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  >
                    <option value="IELTS">IELTS</option>
                    <option value="DET">DET</option>
                    <option value="SAT">SAT</option>
                    <option value="Admissions">Admissions</option>
                    <option value="Research">Research</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Level
                  </label>
                  <select
                    value={courseDraft.level}
                    onChange={(e) =>
                      setCourseDraft({
                        ...courseDraft,
                        level: e.target.value as CourseLevel,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  >
                    <option value="All Levels">All Levels</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Sale Price ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50000}
                    value={courseDraft.priceUsd}
                    onChange={(e) =>
                      setCourseDraft({
                        ...courseDraft,
                        priceUsd: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Original ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50000}
                    value={courseDraft.originalPriceUsd}
                    onChange={(e) =>
                      setCourseDraft({
                        ...courseDraft,
                        originalPriceUsd: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Duration
                  </label>
                  <input
                    type="text"
                    value={courseDraft.duration}
                    onChange={(e) =>
                      setCourseDraft({ ...courseDraft, duration: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Discount Note
                  </label>
                  <input
                    type="text"
                    value={courseDraft.discountLabel}
                    onChange={(e) =>
                      setCourseDraft({
                        ...courseDraft,
                        discountLabel: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Mock Score Scale Label
                  </label>
                  <input
                    type="text"
                    value={courseDraft.targetScoreLabel}
                    onChange={(e) =>
                      setCourseDraft({
                        ...courseDraft,
                        targetScoreLabel: e.target.value,
                      })
                    }
                    placeholder="Band 0.0 – 9.0"
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                  Summary
                </label>
                <textarea
                  rows={2}
                  value={courseDraft.summary}
                  onChange={(e) =>
                    setCourseDraft({ ...courseDraft, summary: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                  Deliverables (one per line)
                </label>
                <textarea
                  rows={3}
                  value={courseDraft.deliverablesText}
                  onChange={(e) =>
                    setCourseDraft({
                      ...courseDraft,
                      deliverablesText: e.target.value,
                    })
                  }
                  placeholder={'4 core modules\nUnlimited AI mock exams\nDownloadable study vault'}
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
              </div>

              {/* Syllabus Modules Builder */}
              <div className="space-y-2 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3.5 dark:border-slate-800 dark:bg-[#0B111E]">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-slate-300">
                  Syllabus Modules ({courseModulesDraft.length})
                </div>
                {courseModulesDraft.map((mod) => (
                  <div
                    key={mod.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#E5E2DC] bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-[#111C2D]"
                  >
                    <span>
                      <strong>{mod.title}</strong> ({mod.lessons.length} lessons)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCourseModulesDraft((prev) =>
                          prev.filter((m) => m.id !== mod.id),
                        )
                      }
                      className="text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <input
                    type="text"
                    value={newModTitle}
                    onChange={(e) => setNewModTitle(e.target.value)}
                    placeholder="Module title..."
                    className="rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#111C2D] dark:text-white"
                  />
                  <input
                    type="text"
                    value={newModDuration}
                    onChange={(e) => setNewModDuration(e.target.value)}
                    placeholder="Week 1"
                    className="rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#111C2D] dark:text-white"
                  />
                </div>
                <input
                  type="text"
                  value={newModSummary}
                  onChange={(e) => setNewModSummary(e.target.value)}
                  placeholder="Module summary..."
                  className="w-full rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#111C2D] dark:text-white"
                />
                <textarea
                  rows={2}
                  value={newModLessons}
                  onChange={(e) => setNewModLessons(e.target.value)}
                  placeholder={'Lesson 1.1\nLesson 1.2'}
                  className="w-full rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#111C2D] dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleAddModuleDraft}
                  className="rounded-lg border border-[var(--accent-primary)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]"
                >
                  + Add Module to Course
                </button>
              </div>

              {/* Study Vault Markdown Resource Builder */}
              <div className="space-y-2 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3.5 dark:border-slate-800 dark:bg-[#0B111E]">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-slate-300">
                  Study Vault Guides ({courseResourcesDraft.length})
                </div>
                {courseResourcesDraft.map((res) => (
                  <div
                    key={res.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#E5E2DC] bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-[#111C2D]"
                  >
                    <span>
                      <strong>{res.title}</strong> · {res.format}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCourseResourcesDraft((prev) =>
                          prev.filter((r) => r.id !== res.id),
                        )
                      }
                      className="text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <input
                    type="text"
                    value={newResGuideTitle}
                    onChange={(e) => setNewResGuideTitle(e.target.value)}
                    placeholder="Guide title..."
                    className="rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#111C2D] dark:text-white"
                  />
                  <select
                    value={newResGuideFormat}
                    onChange={(e) =>
                      setNewResGuideFormat(
                        e.target.value as CourseResource['format'],
                      )
                    }
                    className="rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#111C2D] dark:text-white"
                  >
                    <option value="PDF Guide">PDF Guide</option>
                    <option value="Checklist">Checklist</option>
                    <option value="Template">Template</option>
                    <option value="Practice Set">Practice Set</option>
                  </select>
                </div>
                <input
                  type="text"
                  value={newResGuideSummary}
                  onChange={(e) => setNewResGuideSummary(e.target.value)}
                  placeholder="Short description..."
                  className="w-full rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#111C2D] dark:text-white"
                />
                <textarea
                  rows={2}
                  value={newResGuideMd}
                  onChange={(e) => setNewResGuideMd(e.target.value)}
                  placeholder="Markdown study guide content..."
                  className="w-full rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#111C2D] dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleAddResourceDraft}
                  className="rounded-lg border border-[var(--accent-primary)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]"
                >
                  + Add Study Guide
                </button>
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-[#334155] dark:text-slate-300">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={courseDraft.feeWaiverAvailable}
                    onChange={(e) =>
                      setCourseDraft({
                        ...courseDraft,
                        feeWaiverAvailable: e.target.checked,
                      })
                    }
                  />
                  <span>Scholarship Fee Waiver Eligible</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={courseDraft.active}
                    onChange={(e) =>
                      setCourseDraft({ ...courseDraft, active: e.target.checked })
                    }
                  />
                  <span>Visible in Store</span>
                </label>
              </div>

              {courseFormError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">
                  {courseFormError}
                </p>
              )}

              <button
                type="submit"
                disabled={savingCourse}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {savingCourse
                    ? 'Saving Course...'
                    : editingCourseId
                      ? 'Save Course Changes'
                      : 'Publish Course'}
                </span>
              </button>
            </form>
          </div>

          <div className="space-y-4 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
                  Published Database Courses
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Syncs directly with `/courses` store and student Study Vaults.
                </p>
              </div>
              {adminCourses.length === 0 && (
                <button
                  type="button"
                  onClick={() => void handleSeedDefaultCourses()}
                  disabled={savingCourse}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/10"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Load 5 Starter Courses into Database</span>
                </button>
              )}
            </div>

            {adminCourses.length === 0 ? (
              <div className="rounded-2xl border border-[#E5E2DC] bg-white p-8 text-center text-sm text-[#64748B] dark:border-slate-800 dark:bg-[#111C2D]">
                No custom courses saved in Firestore yet. Public visitors see the 5 default courses.
              </div>
            ) : (
              <div className="space-y-3">
                {adminCourses.map((course) => (
                  <article
                    key={course.id}
                    className={`rounded-2xl border bg-white p-5 dark:bg-[#111C2D] ${
                      course.active
                        ? 'border-[#E5E2DC] dark:border-slate-800'
                        : 'border-dashed border-gray-300 opacity-75 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="font-mono text-[11px] text-[var(--accent-primary)]">
                          {course.category} · ${course.priceUsd} (was $
                          {course.originalPriceUsd}) ·{' '}
                          {course.syllabusModules.length} modules
                        </div>
                        <h3 className="mt-1 font-editorial text-lg font-semibold text-[#0F172A] dark:text-white">
                          {course.title}
                        </h3>
                        <p className="mt-1 text-xs text-[#475569] dark:text-slate-300">
                          {course.summary}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleToggleCourseActive(course)}
                          className="rounded-lg border border-[#E5E2DC] px-2.5 py-1 text-xs font-medium text-[#475569] dark:border-slate-700 dark:text-slate-300"
                        >
                          {course.active ? 'Hide' : 'Show'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEditCourse(course)}
                          className="rounded-lg border border-[#E5E2DC] px-2.5 py-1 text-xs font-semibold text-[var(--accent-primary)] dark:border-slate-700"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCourse(course)}
                          aria-label={`Delete course ${course.title}`}
                          className="rounded-lg border border-[#E5E2DC] p-1.5 text-[#64748B] hover:border-red-300 hover:text-red-600 dark:border-slate-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB: PROMO COUPONS & STUDENT ENROLLMENTS */}
      {activeTab === 'coupons' && (
        <section className="space-y-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveCoupon}
              className="space-y-4 rounded-2xl border border-[#E5E2DC] bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#111C2D]"
            >
              <h2 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
                Create Promo Coupon
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Coupon Code
                  </label>
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="EID30"
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 font-mono text-xs uppercase text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Discount %
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={couponPercent}
                    onChange={(e) => setCouponPercent(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                  Applies To
                </label>
                <select
                  value={couponAppliesTo}
                  onChange={(e) =>
                    setCouponAppliesTo(
                      e.target.value as PromoCoupon['appliesTo'],
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                >
                  <option value="All">All Courses &amp; Offers</option>
                  <option value="Courses">Courses Only</option>
                  <option value="Offers">Offers Only</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                  Description
                </label>
                <input
                  type="text"
                  value={couponDesc}
                  onChange={(e) => setCouponDesc(e.target.value)}
                  placeholder="Seasonal scholarship discount"
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={savingCoupon}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
              >
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{savingCoupon ? 'Saving...' : 'Publish Coupon'}</span>
              </button>
            </form>

            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
                  Active Coupons ({coupons.length})
                </h2>
                {coupons.length === 0 && (
                  <button
                    type="button"
                    onClick={() => void handleSeedDefaultCoupons()}
                    className="rounded-lg border border-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)]"
                  >
                    + Seed NOVA25 &amp; SCHOLAR50
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {coupons.map((c) => (
                  <div
                    key={c.code}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E2DC] bg-white p-4 dark:border-slate-800 dark:bg-[#111C2D]"
                  >
                    <div>
                      <div className="font-mono text-sm font-bold text-[var(--accent-primary)]">
                        {c.code} · {c.discountPercent}% OFF ({c.appliesTo})
                      </div>
                      <p className="text-xs text-[#64748B] dark:text-slate-400">
                        {c.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleToggleCouponActive(c)}
                        className="rounded-lg border border-[#E5E2DC] px-2.5 py-1 text-xs font-medium dark:border-slate-700"
                      >
                        {c.active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteCoupon(c.code)}
                        aria-label={`Delete coupon ${c.code}`}
                        className="rounded-lg border border-[#E5E2DC] p-1.5 text-[#64748B] hover:text-red-600 dark:border-slate-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Student Course Enrollments Audit */}
          <div className="space-y-3 border-t border-[#E5E2DC] pt-6 dark:border-slate-800">
            <h2 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
              Student Course Enrollments ({enrollments.length})
            </h2>
            {enrollments.length === 0 ? (
              <p className="text-xs text-[#64748B]">No course enrollments yet.</p>
            ) : (
              <div className="space-y-3">
                {enrollments.map((enr) => (
                  <article
                    key={enr.id}
                    className="rounded-xl border border-[#E5E2DC] bg-white p-5 dark:border-slate-800 dark:bg-[#111C2D]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="font-mono text-[11px] text-[var(--accent-primary)]">
                          {enr.id} · {enr.enrolledAt} ·{' '}
                          {enr.feeWaiver
                            ? 'Fee Waiver ($0)'
                            : `$${enr.amountPaidUsd}`}
                          {enr.couponCode ? ` · ${enr.couponCode}` : ''}
                        </div>
                        <h3 className="mt-0.5 font-editorial text-lg font-semibold text-[#0F172A] dark:text-white">
                          {enr.courseTitle}
                        </h3>
                        <p className="text-xs text-[#475569] dark:text-slate-300">
                          Student: <strong>{enr.customerName}</strong> (
                          {enr.customerEmail}) ·{' '}
                          {enr.completedLessons.length} lessons completed
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={enrStatusDraft[enr.id] || enr.status}
                          onChange={(e) =>
                            setEnrStatusDraft({
                              ...enrStatusDraft,
                              [enr.id]: e.target.value as EnrollmentStatus,
                            })
                          }
                          className="rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-2.5 py-1.5 text-xs font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          <option value="active">Active</option>
                          <option value="pending_review">Pending Review</option>
                          <option value="revoked">Revoked</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => void handleSaveEnrollmentStatus(enr.id)}
                          className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Update
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={enrNoteDraft[enr.id] ?? ''}
                      onChange={(e) =>
                        setEnrNoteDraft({
                          ...enrNoteDraft,
                          [enr.id]: e.target.value,
                        })
                      }
                      placeholder="Receipt verification note..."
                      className="mt-3 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                    />
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 2: OFFERS MANAGER */}
      {activeTab === 'offers' && (
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <form
              onSubmit={handleSaveOfferSubmit}
              className="space-y-4 rounded-2xl border border-[#E5E2DC] bg-white p-6 dark:border-slate-800 dark:bg-[#111C2D]"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
                  {editingOfferId ? 'Edit Offer' : 'Add New Offer'}
                </h2>
                {editingOfferId && (
                  <button
                    type="button"
                    onClick={handleResetOfferDraft}
                    className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    + Create New Instead
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                  Offer Title
                </label>
                <input
                  type="text"
                  value={offerDraft.title}
                  onChange={(e) =>
                    setOfferDraft({ ...offerDraft, title: e.target.value })
                  }
                  placeholder="e.g. 1-on-1 Common App Essay Clinic"
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Category
                  </label>
                  <select
                    value={offerDraft.category}
                    onChange={(e) =>
                      setOfferDraft({
                        ...offerDraft,
                        category: e.target.value as OfferCategory,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  >
                    <option value="1-on-1 Coaching">1-on-1 Coaching</option>
                    <option value="Admissions">Admissions</option>
                    <option value="Research">Research</option>
                    <option value="Resources">Resources</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Delivery Mode
                  </label>
                  <select
                    value={offerDraft.deliveryMode}
                    onChange={(e) =>
                      setOfferDraft({
                        ...offerDraft,
                        deliveryMode: e.target.value as OfferDeliveryMode,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  >
                    <option value="1-on-1 WhatsApp">1-on-1 WhatsApp</option>
                    <option value="1-on-1 Call">1-on-1 Call</option>
                    <option value="Async Review">Async Review</option>
                    <option value="Cohort & Guide">Cohort &amp; Guide</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Price (USD)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50000}
                    value={offerDraft.priceUsd}
                    onChange={(e) =>
                      setOfferDraft({
                        ...offerDraft,
                        priceUsd: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Billing Label
                  </label>
                  <input
                    type="text"
                    value={offerDraft.billingLabel}
                    onChange={(e) =>
                      setOfferDraft({ ...offerDraft, billingLabel: e.target.value })
                    }
                    placeholder="per session"
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Duration
                  </label>
                  <input
                    type="text"
                    value={offerDraft.duration}
                    onChange={(e) =>
                      setOfferDraft({ ...offerDraft, duration: e.target.value })
                    }
                    placeholder="45 mins"
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Highlight Label
                  </label>
                  <input
                    type="text"
                    value={offerDraft.badge}
                    onChange={(e) =>
                      setOfferDraft({ ...offerDraft, badge: e.target.value })
                    }
                    placeholder="Popular / Scholar Priority"
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={offerDraft.sortOrder}
                    onChange={(e) =>
                      setOfferDraft({
                        ...offerDraft,
                        sortOrder: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                  Summary
                </label>
                <textarea
                  rows={2}
                  value={offerDraft.summary}
                  onChange={(e) =>
                    setOfferDraft({ ...offerDraft, summary: e.target.value })
                  }
                  placeholder="Describe who this offer is for and the exact transformation..."
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                  Deliverables (one item per line)
                </label>
                <textarea
                  rows={4}
                  value={offerDraft.deliverablesText}
                  onChange={(e) =>
                    setOfferDraft({
                      ...offerDraft,
                      deliverablesText: e.target.value,
                    })
                  }
                  placeholder={'45-minute 1-on-1 call\nWritten action roadmap\nFee waiver review'}
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-[#334155] dark:text-slate-300">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={offerDraft.feeWaiverAvailable}
                    onChange={(e) =>
                      setOfferDraft({
                        ...offerDraft,
                        feeWaiverAvailable: e.target.checked,
                      })
                    }
                  />
                  <span>Scholarship fee waiver selectable</span>
                </label>

                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={offerDraft.active}
                    onChange={(e) =>
                      setOfferDraft({ ...offerDraft, active: e.target.checked })
                    }
                  />
                  <span>Visible to customers</span>
                </label>
              </div>

              {offerFormError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">
                  {offerFormError}
                </p>
              )}

              <button
                type="submit"
                disabled={savingOffer}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {savingOffer
                    ? 'Saving...'
                    : editingOfferId
                      ? 'Save Offer Changes'
                      : 'Publish Offer'}
                </span>
              </button>
            </form>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
                  Published Database Offers
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Changes sync directly to the public Offers showcase and Customer Portal.
                </p>
              </div>

              {adminOffers.length === 0 && (
                <button
                  type="button"
                  onClick={() => void handleSeedDefaultOffers()}
                  disabled={savingOffer}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/10"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Load 6 Starter Offers into Database</span>
                </button>
              )}
            </div>

            {adminOffers.length === 0 ? (
              <div className="rounded-2xl border border-[#E5E2DC] bg-white p-8 text-center text-sm text-[#64748B] dark:border-slate-800 dark:bg-[#111C2D] dark:text-slate-400">
                No custom offers saved in Firestore yet. Public visitors currently see the 6 starter offers. Click &ldquo;Load 6 Starter Offers into Database&rdquo; or add a new offer on the left.
              </div>
            ) : (
              <div className="space-y-3">
                {adminOffers.map((offer) => (
                  <article
                    key={offer.id}
                    className={`rounded-2xl border bg-white p-5 dark:bg-[#111C2D] ${
                      offer.active
                        ? 'border-[#E5E2DC] dark:border-slate-800'
                        : 'border-dashed border-gray-300 opacity-75 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="font-mono text-[11px] text-[var(--accent-primary)]">
                          {offer.category} · {offer.deliveryMode} ·{' '}
                          {offer.priceUsd === 0 ? 'Free' : `$${offer.priceUsd}`}
                        </div>
                        <h3 className="mt-1 font-editorial text-lg font-semibold text-[#0F172A] dark:text-white">
                          {offer.title}
                        </h3>
                        <p className="mt-1 text-xs text-[#475569] dark:text-slate-300">
                          {offer.summary}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleToggleOfferActive(offer)}
                          className="rounded-lg border border-[#E5E2DC] px-2.5 py-1 text-xs font-medium text-[#475569] hover:bg-[#F8F7F4] dark:border-slate-700 dark:text-slate-300"
                        >
                          {offer.active ? 'Hide' : 'Show'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEditOffer(offer)}
                          className="rounded-lg border border-[#E5E2DC] px-2.5 py-1 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[#F8F7F4] dark:border-slate-700"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteOffer(offer)}
                          aria-label={`Delete ${offer.title}`}
                          className="rounded-lg border border-[#E5E2DC] p-1.5 text-[#64748B] hover:border-red-300 hover:text-red-600 dark:border-slate-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 3: CUSTOMER ORDERS & 1-ON-1 REQUESTS */}
      {activeTab === 'orders' && (
        <section className="space-y-8">
          {/* Customer Orders */}
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
              Purchased Offers &amp; Orders ({orders.length})
            </h2>
            {orders.length === 0 ? (
              <p className="mt-2 text-xs text-[#64748B] dark:text-slate-400">
                No offer orders yet.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {orders.map((ord) => {
                  const waHref = ord.customerWhatsapp
                    ? buildWhatsAppHref(
                        ord.customerWhatsapp,
                        `Hello ${ord.customerName}, following up on your Sufyan Nova order (${ord.offerTitle}).`,
                      )
                    : null;
                  return (
                    <article
                      key={ord.id}
                      className="rounded-2xl border border-[#E5E2DC] bg-white p-5 dark:border-slate-800 dark:bg-[#111C2D]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="font-mono text-[11px] text-[var(--accent-primary)]">
                            {ord.id} · {ord.submittedAt} ·{' '}
                            {ord.amountUsd === 0 ? 'Fee Waiver ($0)' : `$${ord.amountUsd}`} ·{' '}
                            {ord.paymentMethod}
                          </div>
                          <h3 className="mt-1 font-editorial text-lg font-semibold text-[#0F172A] dark:text-white">
                            {ord.offerTitle}
                          </h3>
                          <p className="text-xs text-[#475569] dark:text-slate-300">
                            Customer: <strong>{ord.customerName}</strong> ({ord.customerEmail})
                            {ord.customerWhatsapp ? ` · WhatsApp: ${ord.customerWhatsapp}` : ''}
                          </p>
                          {ord.notes && (
                            <p className="mt-2 text-xs italic text-[#475569] dark:text-slate-300">
                              &ldquo;{ord.notes}&rdquo;
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={orderStatusDraft[ord.id] || ord.status}
                            onChange={(e) =>
                              setOrderStatusDraft({
                                ...orderStatusDraft,
                                [ord.id]: e.target.value as OrderStatus,
                              })
                            }
                            className="rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-2.5 py-1.5 text-xs font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          >
                            <option value="pending_confirmation">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="scheduled">Scheduled</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>

                          {waHref && (
                            <a
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-600/30 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200"
                            >
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>WhatsApp</span>
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 flex flex-col gap-2 border-t border-[#E5E2DC] pt-3 sm:flex-row dark:border-slate-800">
                        <input
                          type="text"
                          value={orderNotesDraft[ord.id] ?? ''}
                          onChange={(e) =>
                            setOrderNotesDraft({
                              ...orderNotesDraft,
                              [ord.id]: e.target.value,
                            })
                          }
                          placeholder="Add payment link, next step, or confirmation note for the customer..."
                          className="flex-1 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => void handleSaveOrderUpdate(ord.id)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0"
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Save Order Update</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* 1-on-1 Requests */}
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
              1-on-1 WhatsApp, Calls &amp; Custom Requests ({requests.length})
            </h2>
            {requests.length === 0 ? (
              <p className="mt-2 text-xs text-[#64748B] dark:text-slate-400">
                No 1-on-1 or custom offer requests yet.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {requests.map((req) => {
                  const waHref = buildWhatsAppHref(
                    req.whatsappNumber,
                    `Hello ${req.customerName}, regarding your ${req.requestType} (${req.topic}) with Sufyan Nova Enterprises.`,
                  );
                  return (
                    <article
                      key={req.id}
                      className="rounded-2xl border border-[#E5E2DC] bg-white p-5 dark:border-slate-800 dark:bg-[#111C2D]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="font-mono text-[11px] text-[var(--accent-primary)]">
                            {req.requestType} · {req.topic} · {req.preferredDate} @{' '}
                            {req.preferredTime} ({req.timezone})
                          </div>
                          <h3 className="mt-1 font-editorial text-lg font-semibold text-[#0F172A] dark:text-white">
                            {req.customerName}
                          </h3>
                          <p className="text-xs text-[#475569] dark:text-slate-300">
                            Email: {req.customerEmail} · WhatsApp: {req.whatsappNumber}
                            {req.budgetNote ? ` · Budget: ${req.budgetNote}` : ''}
                          </p>
                          <p className="mt-2 text-xs text-[#334155] dark:text-slate-300">
                            {req.details}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={reqStatusDraft[req.id] || req.status}
                            onChange={(e) =>
                              setReqStatusDraft({
                                ...reqStatusDraft,
                                [req.id]: e.target.value as OfferRequestStatus,
                              })
                            }
                            className="rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-2.5 py-1.5 text-xs font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          >
                            <option value="requested">Requested</option>
                            <option value="approved">Approved</option>
                            <option value="scheduled">Scheduled</option>
                            <option value="completed">Completed</option>
                            <option value="declined">Declined</option>
                          </select>

                          {waHref && (
                            <a
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-600/30 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200"
                            >
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Message on WhatsApp</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#E5E2DC] pt-3 sm:grid-cols-12 dark:border-slate-800">
                        <input
                          type="text"
                          value={reqResponseDraft[req.id] ?? ''}
                          onChange={(e) =>
                            setReqResponseDraft({
                              ...reqResponseDraft,
                              [req.id]: e.target.value,
                            })
                          }
                          placeholder="Response message or custom offer quote..."
                          className="sm:col-span-6 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                        />
                        <input
                          type="url"
                          value={reqMeetingDraft[req.id] ?? ''}
                          onChange={(e) =>
                            setReqMeetingDraft({
                              ...reqMeetingDraft,
                              [req.id]: e.target.value,
                            })
                          }
                          placeholder="Meeting / Call link (https://...)"
                          className="sm:col-span-4 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => void handleSaveRequestUpdate(req.id)}
                          className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Save</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB: USERS DIRECTORY & ACCESS RESTRICTIONS */}
      {activeTab === 'users' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
                Registered Students &amp; Account Controls ({customers.length})
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Inspect onboarding details, active enrollments, or restrict suspicious accounts.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name, email, city..."
                className="w-full rounded-lg border border-[#E5E2DC] bg-white py-2 pr-3 pl-9 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#111C2D] dark:text-white"
              />
            </div>
          </div>

          {filteredCustomers.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-10 text-center text-sm text-[#64748B] dark:border-slate-800 dark:bg-[#111C2D]">
              No matching student accounts found.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredCustomers.map((cust) => {
                const courseCount = enrollmentsByUid.get(cust.uid) ?? 0;
                const isSelf = cust.uid === user?.uid;
                return (
                  <article
                    key={cust.uid}
                    className={`rounded-2xl border bg-white p-5 dark:bg-[#111C2D] ${
                      cust.restricted
                        ? 'border-red-300 dark:border-red-900/60'
                        : 'border-[#E5E2DC] dark:border-slate-800'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                          <span className="font-semibold text-[var(--accent-primary)]">
                            {cust.role.toUpperCase()}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums text-[#64748B] dark:text-slate-400">
                            {courseCount} enrolled course(s)
                          </span>
                          {cust.restricted && (
                            <span className="font-semibold text-red-600 dark:text-red-400">
                              · RESTRICTED
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1 font-editorial text-lg font-semibold text-[#0F172A] dark:text-white">
                          {cust.name}{' '}
                          <span className="font-mono text-xs font-normal text-[#64748B] dark:text-slate-400">
                            ({cust.email})
                          </span>
                        </h3>
                        <p className="mt-1 text-xs text-[#475569] dark:text-slate-300">
                          Location: {cust.countryCity || 'Not set'} · Stage:{' '}
                          {cust.educationLevel || 'Not set'}
                          {cust.whatsapp ? ` · WhatsApp: ${cust.whatsapp}` : ''}
                        </p>
                        {cust.targetGoal && (
                          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                            Goal: {cust.targetGoal}
                          </p>
                        )}
                      </div>

                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => void handleToggleUserRestriction(cust)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                            cust.restricted
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300'
                              : 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300'
                          }`}
                        >
                          <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {cust.restricted ? 'Restore Access' : 'Restrict Account'}
                          </span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB: BUG REPORTS TRACKER */}
      {activeTab === 'bugs' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
                Bug Reports Tracker ({bugReports.length})
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                User-submitted bug reports with auto-captured URLs and screenshots.
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-[#E5E2DC] bg-white p-1 dark:border-slate-800 dark:bg-[#111C2D]">
              {(['All', 'Open', 'In Progress', 'Resolved'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setBugFilter(st)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                    bugFilter === st
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'text-[#475569] dark:text-slate-400'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {filteredBugs.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-10 text-center text-sm text-[#64748B] dark:border-slate-800 dark:bg-[#111C2D]">
              No bug reports in this status filter.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredBugs.map((bug) => {
                const safeShot = isSafeDataImageUrl(bug.screenshotDataUrl);
                return (
                  <article
                    key={bug.id}
                    className="rounded-2xl border border-[#E5E2DC] bg-white p-5 dark:border-slate-800 dark:bg-[#111C2D]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="font-mono text-[11px] text-[var(--accent-secondary)]">
                          {bug.id} · {bug.category} · {bug.submittedAt} · Page:{' '}
                          <span className="text-[#0F172A] dark:text-white">
                            {bug.pageUrl}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-[#475569] dark:text-slate-300">
                          Reporter: <strong>{bug.reporterName}</strong>{' '}
                          {bug.reporterEmail ? `(${bug.reporterEmail})` : ''}
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#0F172A] dark:text-slate-200">
                          {bug.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={bugStatusDraft[bug.id] || bug.status}
                          onChange={(e) =>
                            setBugStatusDraft({
                              ...bugStatusDraft,
                              [bug.id]: e.target.value as BugStatus,
                            })
                          }
                          className="rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-2.5 py-1.5 text-xs font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          <option value="Open">Open</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => void handleDeleteBug(bug.id)}
                          aria-label={`Delete bug report ${bug.id}`}
                          className="rounded-lg border border-[#E5E2DC] p-1.5 text-[#64748B] hover:border-red-300 hover:text-red-600 dark:border-slate-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {safeShot && (
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() => setLightboxShotUrl(bug.screenshotDataUrl)}
                          className="overflow-hidden rounded-lg border border-[#E5E2DC] hover:opacity-90 dark:border-slate-700"
                        >
                          <img
                            src={bug.screenshotDataUrl}
                            alt={`Screenshot for bug ${bug.id}`}
                            className="h-24 w-auto object-cover"
                          />
                        </button>
                      </div>
                    )}

                    <div className="mt-4 flex flex-col gap-2 border-t border-[#E5E2DC] pt-3 sm:flex-row dark:border-slate-800">
                      <input
                        type="text"
                        value={bugNotesDraft[bug.id] ?? ''}
                        onChange={(e) =>
                          setBugNotesDraft({
                            ...bugNotesDraft,
                            [bug.id]: e.target.value,
                          })
                        }
                        placeholder="Internal resolution notes..."
                        className="flex-1 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveBugUpdate(bug.id)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Save Bug Status</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {lightboxShotUrl && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Bug screenshot preview"
              onClick={() => setLightboxShotUrl(null)}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative max-h-[90vh] max-w-4xl"
              >
                <button
                  type="button"
                  onClick={() => setLightboxShotUrl(null)}
                  aria-label="Close screenshot preview"
                  className="absolute -top-3 -right-3 rounded-full bg-white p-1.5 text-slate-900 shadow-lg"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
                <img
                  src={lightboxShotUrl}
                  alt="Expanded bug screenshot"
                  className="max-h-[85vh] rounded-xl object-contain"
                />
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: SITE INFO, RESEARCH, PORTFOLIO & FAQ CMS */}
      {activeTab === 'cms' && (
        <section className="space-y-8">
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 dark:border-slate-800 dark:bg-[#111C2D]">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E2DC] pb-4 dark:border-slate-800">
              <div>
                <h2 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
                  Global Site Details &amp; Founder Bio
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Edit core copy below, then click &ldquo;Publish Site Live&rdquo; to save permanently for every visitor worldwide.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handlePublishSiteConfig()}
                disabled={publishingCms}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{publishingCms ? 'Publishing...' : 'Publish All Changes Live'}</span>
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                  Hero Headline
                </label>
                <input
                  type="text"
                  value={siteConfig.hero.headline}
                  onChange={(e) =>
                    onUpdateSiteConfig((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, headline: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                  Public Contact Email
                </label>
                <input
                  type="email"
                  value={siteConfig.contact.email}
                  onChange={(e) =>
                    onUpdateSiteConfig((prev) => ({
                      ...prev,
                      contact: { ...prev.contact, email: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                  Hero Subheadline
                </label>
                <textarea
                  rows={2}
                  value={siteConfig.hero.subheadline}
                  onChange={(e) =>
                    onUpdateSiteConfig((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, subheadline: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                  Founder Bio (Portfolio &amp; Customer Explore Hub)
                </label>
                <textarea
                  rows={3}
                  value={siteConfig.portfolioSection.founderBio}
                  onChange={(e) =>
                    onUpdateSiteConfig((prev) => ({
                      ...prev,
                      portfolioSection: {
                        ...prev.portfolioSection,
                        founderBio: e.target.value,
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Research Cards Editor */}
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 dark:border-slate-800 dark:bg-[#111C2D]">
            <h3 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
              Research Feature Cards ({siteConfig.researchSection.cards.length})
            </h3>
            <div className="mt-4 space-y-2.5">
              {siteConfig.researchSection.cards.map((card) => (
                <div
                  key={card.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div>
                    <div className="font-mono text-[11px] text-[var(--accent-primary)]">
                      {card.status}
                    </div>
                    <div className="text-sm font-semibold text-[#0F172A] dark:text-white">
                      {card.title}
                    </div>
                    <p className="mt-0.5 text-xs text-[#475569] dark:text-slate-300">
                      {card.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveResearchCard(card.id)}
                    aria-label={`Delete research card ${card.title}`}
                    className="rounded p-1 text-[#64748B] hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddResearchCard}
              className="mt-4 grid grid-cols-1 gap-3 border-t border-[#E5E2DC] pt-4 sm:grid-cols-12 dark:border-slate-800"
            >
              <input
                type="text"
                value={newResTitle}
                onChange={(e) => setNewResTitle(e.target.value)}
                placeholder="New research card title..."
                className="sm:col-span-5 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              />
              <input
                type="text"
                value={newResStatus}
                onChange={(e) => setNewResStatus(e.target.value)}
                placeholder="Status (e.g. Manuscript Preparation)"
                className="sm:col-span-3 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              />
              <input
                type="text"
                value={newResDesc}
                onChange={(e) => setNewResDesc(e.target.value)}
                placeholder="Concise summary..."
                className="sm:col-span-4 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              />
              <button
                type="submit"
                className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Research Card</span>
              </button>
            </form>
          </div>

          {/* Portfolio Initiatives Editor */}
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 dark:border-slate-800 dark:bg-[#111C2D]">
            <h3 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
              Portfolio Initiatives ({siteConfig.portfolioInitiatives.length})
            </h3>
            <div className="mt-4 space-y-2.5">
              {siteConfig.portfolioInitiatives.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div>
                    <div className="font-mono text-[11px] text-[var(--accent-primary)]">
                      {item.category} · {item.period} · {item.impactMetric}
                    </div>
                    <div className="text-sm font-semibold text-[#0F172A] dark:text-white">
                      {item.title}
                    </div>
                    <p className="mt-0.5 text-xs text-[#475569] dark:text-slate-300">
                      {item.summary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemovePortfolioInitiative(item.id)}
                    aria-label={`Delete portfolio initiative ${item.title}`}
                    className="rounded p-1 text-[#64748B] hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddPortfolioInitiative}
              className="mt-4 grid grid-cols-1 gap-3 border-t border-[#E5E2DC] pt-4 sm:grid-cols-12 dark:border-slate-800"
            >
              <input
                type="text"
                value={newPortTitle}
                onChange={(e) => setNewPortTitle(e.target.value)}
                placeholder="New portfolio milestone / leadership role..."
                className="sm:col-span-5 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              />
              <select
                value={newPortCategory}
                onChange={(e) =>
                  setNewPortCategory(
                    e.target.value as PortfolioInitiative['category'],
                  )
                }
                className="sm:col-span-3 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              >
                <option value="Leadership">Leadership</option>
                <option value="Curriculum">Curriculum</option>
                <option value="Relief Logistics">Relief Logistics</option>
                <option value="Distinctions">Distinctions</option>
              </select>
              <input
                type="text"
                value={newPortPeriod}
                onChange={(e) => setNewPortPeriod(e.target.value)}
                placeholder="Period (e.g. 2025)"
                className="sm:col-span-2 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              />
              <input
                type="text"
                value={newPortMetric}
                onChange={(e) => setNewPortMetric(e.target.value)}
                placeholder="Metric badge"
                className="sm:col-span-2 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              />
              <input
                type="text"
                value={newPortOrg}
                onChange={(e) => setNewPortOrg(e.target.value)}
                placeholder="Organization"
                className="sm:col-span-4 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              />
              <input
                type="text"
                value={newPortSummary}
                onChange={(e) => setNewPortSummary(e.target.value)}
                placeholder="Impact summary..."
                className="sm:col-span-5 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              />
              <button
                type="submit"
                className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Portfolio Update</span>
              </button>
            </form>
          </div>

          {/* FAQs Editor */}
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 dark:border-slate-800 dark:bg-[#111C2D]">
            <h3 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
              FAQs &amp; Program Details ({(siteConfig.faqs ?? []).length})
            </h3>
            <div className="mt-4 space-y-2.5">
              {(siteConfig.faqs ?? []).map((faq) => (
                <div
                  key={faq.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div>
                    <div className="font-mono text-[11px] text-[var(--accent-primary)]">
                      {faq.category}
                    </div>
                    <div className="text-sm font-semibold text-[#0F172A] dark:text-white">
                      {faq.question}
                    </div>
                    <p className="mt-0.5 text-xs text-[#475569] dark:text-slate-300">
                      {faq.answer}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveFaq(faq.id)}
                    aria-label={`Delete FAQ ${faq.question}`}
                    className="rounded p-1 text-[#64748B] hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddFaq}
              className="mt-4 grid grid-cols-1 gap-3 border-t border-[#E5E2DC] pt-4 sm:grid-cols-12 dark:border-slate-800"
            >
              <input
                type="text"
                value={newFaqQuestion}
                onChange={(e) => setNewFaqQuestion(e.target.value)}
                placeholder="FAQ Question..."
                className="sm:col-span-5 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              />
              <input
                type="text"
                value={newFaqCategory}
                onChange={(e) => setNewFaqCategory(e.target.value)}
                placeholder="Category (e.g. Consultancy)"
                className="sm:col-span-2 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              />
              <input
                type="text"
                value={newFaqAnswer}
                onChange={(e) => setNewFaqAnswer(e.target.value)}
                placeholder="Clear answer..."
                className="sm:col-span-3 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              />
              <button
                type="submit"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add FAQ</span>
              </button>
            </form>
          </div>
        </section>
      )}

      {/* TAB 5: EMAIL DELIVERY DIAGNOSTICS & WHATSAPP CONFIG */}
      {activeTab === 'email' && (
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-5 rounded-2xl border border-[#E5E2DC] bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#111C2D]">
            <div>
              <p className="font-mono text-xs font-medium text-[var(--accent-primary)]">
                EMAIL ALERTS DIAGNOSTICS
              </p>
              <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#0F172A] dark:text-white">
                Direct Inquiry &amp; Order Email Delivery
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                Every student inquiry, purchased offer, and 1-on-1 WhatsApp/Call request is saved permanently in Firestore above AND triggers email forwarding to both{' '}
                <span className="font-mono">{AUTHORIZED_FOUNDER_EMAILS[1]}</span> and{' '}
                <span className="font-mono">{AUTHORIZED_FOUNDER_EMAILS[0]}</span>.
              </p>
            </div>

            <div className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-4 text-xs dark:border-slate-800 dark:bg-slate-900/60">
              <div className="font-mono font-semibold text-[#0F172A] dark:text-white">
                Server Provider:{' '}
                {deliveryStatus?.emailConfigured
                  ? `Active (${deliveryStatus.provider.toUpperCase()})`
                  : 'Not yet configured in Secrets (using FormSubmit relay)'}
              </div>
              <p className="mt-2 leading-relaxed text-[#475569] dark:text-slate-300">
                <strong>Why emails may not appear yet:</strong> Until{' '}
                <span className="font-mono">SMTP_USER</span> +{' '}
                <span className="font-mono">SMTP_PASS</span> (a Google App Password) or{' '}
                <span className="font-mono">RESEND_API_KEY</span> are added in AI Studio{' '}
                <strong>Settings &gt; Secrets</strong>, email forwarding relies on FormSubmit, which sends a one-time <strong>&ldquo;Activate Form&rdquo;</strong> link to your Gmail Inbox or Spam folder.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              {AUTHORIZED_FOUNDER_EMAILS.map((email) => (
                <button
                  key={email}
                  type="button"
                  disabled={testingEmailTarget !== null}
                  onClick={() => void handleSendTestEmail(email)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {testingEmailTarget === email
                      ? 'Sending Test...'
                      : `Send Test / Activate: ${email}`}
                  </span>
                </button>
              ))}
            </div>

            {emailTestResult && (
              <div
                role="status"
                className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs leading-relaxed text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200"
              >
                {emailTestResult}
              </div>
            )}
          </div>

          <div className="space-y-4 rounded-2xl border border-[#E5E2DC] bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#111C2D]">
            <h3 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-white">
              WhatsApp Business Desk
            </h3>
            <p className="text-xs leading-relaxed text-[#475569] dark:text-slate-300">
              Add your WhatsApp number (including country code, e.g.{' '}
              <span className="font-mono">+92 300 1234567</span>) to unlock direct 1-click WhatsApp links inside the Customer Portal and Contact Desk. Leave blank to keep booking strictly inside the Portal request form.
            </p>

            <div>
              <label
                htmlFor="admin-whatsapp-number"
                className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
              >
                Founder WhatsApp Number
              </label>
              <input
                id="admin-whatsapp-number"
                type="text"
                value={siteConfig.whatsappNumber ?? ''}
                onChange={(e) =>
                  onUpdateSiteConfig((prev) => ({
                    ...prev,
                    whatsappNumber: e.target.value,
                  }))
                }
                placeholder="+92 300 0000000"
                className="mt-1.5 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
              />
            </div>

            <button
              type="button"
              onClick={() => void handlePublishSiteConfig()}
              disabled={publishingCms}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save &amp; Publish WhatsApp Setting</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
