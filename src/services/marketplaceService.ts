import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type {
  BugCategory,
  BugReportRecord,
  BugStatus,
  CartItem,
  CourseCategory,
  CourseItem,
  CustomerProfile,
  EnrollmentPaymentMethod,
  EnrollmentRecord,
  EnrollmentStatus,
  MockExamAttempt,
  MockExamQuestion,
  OfferItem,
  OfferRequestRecord,
  OfferRequestStatus,
  OrderRecord,
  OrderStatus,
  PromoCoupon,
  SiteConfig,
} from '../types';
import { computeItemCheckoutPrice } from '../utils/commerce';
import { notifyAdminByEmail } from './inquiryService';

function generateRecordId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now()}-${rand}`;
}

function formatToday(): string {
  return new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// ============================================================================
// Published Site Config CMS (Global Admin Updates)
// ============================================================================

export async function fetchPublishedSiteConfig(): Promise<SiteConfig | null> {
  const path = 'siteConfig/main';
  try {
    const snap = await getDoc(doc(db, 'siteConfig', 'main'));
    if (!snap.exists()) {
      return null;
    }
    const raw = snap.data() as Record<string, unknown>;
    const { updatedAt: _u, updatedBy: _b, ...rest } = raw;
    void _u;
    void _b;
    return rest as unknown as SiteConfig;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function publishSiteConfigAdmin(
  config: SiteConfig,
  adminEmail: string,
): Promise<void> {
  const path = 'siteConfig/main';
  const payload = {
    brandName: config.brandName.trim().slice(0, 80),
    founderName: config.founderName.trim().slice(0, 80),
    themePresetId: config.themePresetId.trim().slice(0, 40),
    whatsappNumber: (config.whatsappNumber ?? '').trim().slice(0, 32),
    sectionOrder: config.sectionOrder.slice(0, 10),
    hiddenSections: config.hiddenSections.slice(0, 10),
    hero: config.hero,
    pillars: config.pillars,
    researchSection: config.researchSection,
    consultancySection: config.consultancySection,
    portfolioSection: config.portfolioSection,
    coreValuesHeader: config.coreValuesHeader,
    coreValues: config.coreValues.slice(0, 20),
    galleryHeader: config.galleryHeader,
    gallery: config.gallery.slice(0, 30),
    publicationsHeader: config.publicationsHeader,
    publications: config.publications.slice(0, 40),
    consultancyPrograms: config.consultancyPrograms.slice(0, 20),
    portfolioInitiatives: config.portfolioInitiatives.slice(0, 30),
    faqs: (config.faqs ?? []).slice(0, 20),
    contact: config.contact,
    updatedAt: serverTimestamp(),
    updatedBy: adminEmail.trim().slice(0, 160),
  };

  try {
    await setDoc(doc(db, 'siteConfig', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================================
// Offers Catalog (Public active read, Admin full CRUD)
// ============================================================================

export async function fetchActiveOffers(): Promise<OfferItem[]> {
  const path = 'offers';
  try {
    const q = query(
      collection(db, path),
      where('active', '==', true),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as OfferItem)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllOffersAdmin(): Promise<OfferItem[]> {
  const path = 'offers';
  try {
    const q = query(
      collection(db, path),
      orderBy('sortOrder', 'asc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as OfferItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveOfferAdmin(
  offer: OfferItem,
  isNew: boolean,
): Promise<void> {
  const path = `offers/${offer.id}`;
  const docRef = doc(db, 'offers', offer.id);

  try {
    const payload = {
      id: offer.id,
      title: offer.title.trim().slice(0, 140),
      category: offer.category,
      deliveryMode: offer.deliveryMode,
      priceUsd: Number(offer.priceUsd),
      billingLabel: offer.billingLabel.trim().slice(0, 60),
      duration: offer.duration.trim().slice(0, 60),
      badge: offer.badge.trim().slice(0, 60),
      summary: offer.summary.trim().slice(0, 500),
      deliverables: offer.deliverables.slice(0, 12),
      feeWaiverAvailable: Boolean(offer.feeWaiverAvailable),
      active: Boolean(offer.active),
      sortOrder: Number(offer.sortOrder) || 0,
      createdAt: isNew ? serverTimestamp() : offer.createdAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path,
    );
  }
}

export async function deleteOfferAdmin(offerId: string): Promise<void> {
  const path = `offers/${offerId}`;
  try {
    await deleteDoc(doc(db, 'offers', offerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultOffersAdmin(
  defaults: readonly OfferItem[],
): Promise<void> {
  for (const offer of defaults) {
    await saveOfferAdmin(offer, true);
  }
}

// ============================================================================
// Courses Catalog & Syllabus (Public active read, Admin full CRUD)
// ============================================================================

export async function fetchActiveCourses(): Promise<CourseItem[]> {
  const path = 'courses';
  try {
    const q = query(
      collection(db, path),
      where('active', '==', true),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as CourseItem)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllCoursesAdmin(): Promise<CourseItem[]> {
  const path = 'courses';
  try {
    const q = query(
      collection(db, path),
      orderBy('sortOrder', 'asc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CourseItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCourseAdmin(
  course: CourseItem,
  isNew: boolean,
): Promise<void> {
  const path = `courses/${course.id}`;
  const docRef = doc(db, 'courses', course.id);
  try {
    const payload = {
      id: course.id,
      title: course.title.trim().slice(0, 140),
      category: course.category,
      level: course.level,
      priceUsd: Number(course.priceUsd),
      originalPriceUsd: Number(course.originalPriceUsd),
      discountLabel: course.discountLabel.trim().slice(0, 60),
      badge: course.badge.trim().slice(0, 60),
      duration: course.duration.trim().slice(0, 60),
      summary: course.summary.trim().slice(0, 500),
      deliverables: course.deliverables.slice(0, 12),
      syllabusModules: course.syllabusModules.slice(0, 20),
      resources: course.resources.slice(0, 20),
      mockExamConfig: course.mockExamConfig,
      feeWaiverAvailable: Boolean(course.feeWaiverAvailable),
      active: Boolean(course.active),
      sortOrder: Number(course.sortOrder) || 0,
      createdAt: isNew ? serverTimestamp() : course.createdAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path,
    );
  }
}

export async function deleteCourseAdmin(courseId: string): Promise<void> {
  const path = `courses/${courseId}`;
  try {
    await deleteDoc(doc(db, 'courses', courseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultCoursesAdmin(
  defaults: readonly CourseItem[],
): Promise<void> {
  for (const course of defaults) {
    await saveCourseAdmin(course, true);
  }
}

// ============================================================================
// Promo Coupons (Exact code lookup for signed-in checkout, Admin CRUD)
// ============================================================================

export async function lookupActivePromoCoupon(
  rawCode: string,
): Promise<PromoCoupon | null> {
  const normalized = rawCode.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{3,32}$/.test(normalized)) {
    return null;
  }
  const path = `coupons/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'coupons', normalized));
    if (!snap.exists()) {
      return null;
    }
    const coupon = snap.data() as PromoCoupon;
    return coupon.active ? coupon : null;
  } catch {
    return null;
  }
}

export async function fetchAllCouponsAdmin(): Promise<PromoCoupon[]> {
  const path = 'coupons';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PromoCoupon);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCouponAdmin(
  coupon: PromoCoupon,
  isNew: boolean,
): Promise<void> {
  const normalizedCode = coupon.code.trim().toUpperCase().slice(0, 32);
  const path = `coupons/${normalizedCode}`;
  try {
    await setDoc(doc(db, 'coupons', normalizedCode), {
      code: normalizedCode,
      discountPercent: Math.max(1, Math.min(100, Number(coupon.discountPercent) || 10)),
      description: coupon.description.trim().slice(0, 160),
      appliesTo: coupon.appliesTo,
      active: Boolean(coupon.active),
      createdAt: isNew ? serverTimestamp() : coupon.createdAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path,
    );
  }
}

export async function deleteCouponAdmin(code: string): Promise<void> {
  const normalizedCode = code.trim().toUpperCase();
  const path = `coupons/${normalizedCode}`;
  try {
    await deleteDoc(doc(db, 'coupons', normalizedCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultCouponsAdmin(
  defaults: readonly PromoCoupon[],
): Promise<void> {
  for (const coupon of defaults) {
    await saveCouponAdmin(coupon, true);
  }
}

// ============================================================================
// Customer / Student Profile (Strict Owner & Admin Directory)
// ============================================================================

export async function fetchCustomerProfile(
  uid: string,
): Promise<CustomerProfile | null> {
  const path = `customers/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'customers', uid));
    if (!snap.exists()) {
      return null;
    }
    const raw = snap.data() as Partial<CustomerProfile>;
    return {
      uid: raw.uid || uid,
      name: raw.name || 'Scholar',
      email: raw.email || '',
      whatsapp: raw.whatsapp || '',
      countryCity: raw.countryCity || '',
      educationLevel: raw.educationLevel || raw.academicLevel || '',
      academicLevel: raw.academicLevel,
      targetGoal: raw.targetGoal || '',
      role: raw.role || 'student',
      restricted: Boolean(raw.restricted),
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertCustomerProfile(
  profile: {
    uid: string;
    name: string;
    email: string;
    whatsapp: string;
    countryCity: string;
    educationLevel: string;
    targetGoal: string;
  },
  existsAlready: boolean,
): Promise<void> {
  const path = `customers/${profile.uid}`;
  const docRef = doc(db, 'customers', profile.uid);
  try {
    if (!existsAlready) {
      await setDoc(docRef, {
        uid: profile.uid,
        name: profile.name.trim().slice(0, 120) || 'Scholar',
        email: profile.email.trim().slice(0, 160),
        whatsapp: profile.whatsapp.trim().slice(0, 32),
        countryCity: profile.countryCity.trim().slice(0, 120),
        educationLevel: profile.educationLevel.trim().slice(0, 80),
        academicLevel: profile.educationLevel.trim().slice(0, 80),
        targetGoal: profile.targetGoal.trim().slice(0, 240),
        role: 'student',
        restricted: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        name: profile.name.trim().slice(0, 120) || 'Scholar',
        whatsapp: profile.whatsapp.trim().slice(0, 32),
        countryCity: profile.countryCity.trim().slice(0, 120),
        educationLevel: profile.educationLevel.trim().slice(0, 80),
        academicLevel: profile.educationLevel.trim().slice(0, 80),
        targetGoal: profile.targetGoal.trim().slice(0, 240),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAllCustomersAdmin(): Promise<CustomerProfile[]> {
  const path = 'customers';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const raw = d.data() as Partial<CustomerProfile>;
      return {
        uid: raw.uid || d.id,
        name: raw.name || 'Scholar',
        email: raw.email || '',
        whatsapp: raw.whatsapp || '',
        countryCity: raw.countryCity || '',
        educationLevel: raw.educationLevel || raw.academicLevel || '',
        targetGoal: raw.targetGoal || '',
        role: raw.role || 'student',
        restricted: Boolean(raw.restricted),
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateCustomerRestrictionAdmin(
  uid: string,
  restricted: boolean,
): Promise<void> {
  const path = `customers/${uid}`;
  try {
    await updateDoc(doc(db, 'customers', uid), {
      restricted: Boolean(restricted),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// Cart Checkout -> Course Enrollments & Offer Orders
// ============================================================================

export async function checkoutCartItems(
  params: {
    customerUid: string;
    customerName: string;
    customerEmail: string;
    customerWhatsapp: string;
    items: readonly CartItem[];
    coupon: PromoCoupon | null;
    applyFeeWaiver: boolean;
    paymentMethod: EnrollmentPaymentMethod;
    receiptNote: string;
  },
  recipientEmail: string,
): Promise<{
  enrollments: EnrollmentRecord[];
  orders: OrderRecord[];
  emailDelivered: boolean;
}> {
  const enrolledAt = formatToday();
  const createdEnrollments: EnrollmentRecord[] = [];
  const createdOrders: OrderRecord[] = [];

  for (const item of params.items) {
    const amountPaidUsd = computeItemCheckoutPrice(
      item,
      params.coupon,
      params.applyFeeWaiver,
    );

    if (item.kind === 'course') {
      const id = generateRecordId('ENR');
      const cleanEnrollment: EnrollmentRecord = {
        id,
        customerUid: params.customerUid,
        customerName: params.customerName.trim().slice(0, 120),
        customerEmail: params.customerEmail.trim().slice(0, 160),
        courseId: item.id,
        courseTitle: item.title.slice(0, 140),
        courseCategory: (item.category as CourseCategory) || 'IELTS',
        amountPaidUsd,
        originalPriceUsd: Number(item.originalPriceUsd || item.priceUsd),
        couponCode: params.applyFeeWaiver ? '' : params.coupon?.code || '',
        feeWaiver: Boolean(params.applyFeeWaiver && item.feeWaiverAvailable),
        paymentMethod: params.applyFeeWaiver
          ? 'Scholarship Fee Waiver'
          : params.paymentMethod,
        receiptNote: params.receiptNote.trim().slice(0, 300),
        completedLessons: [],
        status: 'active',
        enrolledAt,
      };

      try {
        await setDoc(doc(db, 'enrollments', id), {
          ...cleanEnrollment,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        createdEnrollments.push(cleanEnrollment);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `enrollments/${id}`);
      }
    } else {
      const id = generateRecordId('ORD');
      const cleanOrder: OrderRecord = {
        id,
        customerUid: params.customerUid,
        customerName: params.customerName.trim().slice(0, 120),
        customerEmail: params.customerEmail.trim().slice(0, 160),
        customerWhatsapp: params.customerWhatsapp.trim().slice(0, 32),
        offerId: item.id,
        offerTitle: item.title.slice(0, 140),
        deliveryMode: '1-on-1 WhatsApp',
        amountUsd: amountPaidUsd,
        paymentMethod: params.applyFeeWaiver
          ? 'Scholarship Fee Waiver'
          : params.paymentMethod === 'Direct Checkout'
            ? 'Card / Payment Link'
            : params.paymentMethod,
        preferredSchedule: 'To be coordinated',
        notes: params.receiptNote.trim().slice(0, 2000),
        status: 'pending_confirmation',
        adminNotes: '',
        submittedAt: enrolledAt,
      };

      try {
        await setDoc(doc(db, 'orders', id), {
          ...cleanOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        createdOrders.push(cleanOrder);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `orders/${id}`);
      }
    }
  }

  const lines = [
    `New Checkout Summary (${enrolledAt})`,
    `Student: ${params.customerName} (${params.customerEmail})`,
    `Courses Unlocked: ${createdEnrollments.map((e) => `${e.courseTitle} ($${e.amountPaidUsd})`).join(', ') || 'None'}`,
    `Mentorship Orders: ${createdOrders.map((o) => `${o.offerTitle} ($${o.amountUsd})`).join(', ') || 'None'}`,
    `Coupon: ${params.coupon?.code || 'None'} | Fee Waiver: ${params.applyFeeWaiver ? 'Yes' : 'No'}`,
    `Receipt / Note: ${params.receiptNote || 'Instant Checkout'}`,
  ].join('\n');

  const notifyRes = await notifyAdminByEmail({
    id:
      createdEnrollments[0]?.id ||
      createdOrders[0]?.id ||
      generateRecordId('CHK'),
    name: params.customerName,
    email: params.customerEmail,
    track: 'Course Enrollment',
    message: lines,
    submittedAt: enrolledAt,
    recipientEmail,
  });

  return {
    enrollments: createdEnrollments,
    orders: createdOrders,
    emailDelivered: notifyRes.emailDelivered,
  };
}

export async function fetchCustomerEnrollments(
  uid: string,
): Promise<EnrollmentRecord[]> {
  const path = 'enrollments';
  try {
    const q = query(
      collection(db, path),
      where('customerUid', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EnrollmentRecord).reverse();
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllEnrollmentsAdmin(): Promise<EnrollmentRecord[]> {
  const path = 'enrollments';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EnrollmentRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleEnrollmentLessonCompleted(
  enrollmentId: string,
  nextCompletedLessons: string[],
): Promise<void> {
  const path = `enrollments/${enrollmentId}`;
  try {
    await updateDoc(doc(db, 'enrollments', enrollmentId), {
      completedLessons: nextCompletedLessons.slice(0, 60),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateEnrollmentStatusAdmin(
  enrollmentId: string,
  status: EnrollmentStatus,
  receiptNote: string,
): Promise<void> {
  const path = `enrollments/${enrollmentId}`;
  try {
    await updateDoc(doc(db, 'enrollments', enrollmentId), {
      status,
      receiptNote: receiptNote.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// AI Mock Exam Engine (Authenticated Client <-> Server Gemini + Firestore)
// ============================================================================

async function getBearerAuthHeader(): Promise<string> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) {
    throw new Error('Sign in required to launch an AI Mock Exam.');
  }
  return `Bearer ${token}`;
}

export async function generateAiMockExam(params: {
  courseTitle: string;
  examType: CourseCategory;
  focusArea?: string;
}): Promise<{ instructions: string; questions: MockExamQuestion[] }> {
  const authorization = await getBearerAuthHeader();
  const response = await fetch('/api/mock-exams/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: authorization,
    },
    body: JSON.stringify(params),
  });
  const payload = (await response.json()) as {
    instructions?: string;
    questions?: MockExamQuestion[];
    error?: string;
  };
  if (!response.ok || !payload.questions) {
    throw new Error(
      payload.error || 'Could not generate AI Mock Exam right now.',
    );
  }
  return {
    instructions:
      payload.instructions ||
      'Answer every prompt carefully before submitting for AI grading.',
    questions: payload.questions,
  };
}

export async function gradeAndSaveMockExam(params: {
  customerUid: string;
  courseId: string;
  courseTitle: string;
  examType: CourseCategory;
  durationSeconds: number;
  questions: MockExamQuestion[];
  userAnswers: string[];
}): Promise<MockExamAttempt> {
  const authorization = await getBearerAuthHeader();
  const response = await fetch('/api/mock-exams/grade', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: authorization,
    },
    body: JSON.stringify({
      courseTitle: params.courseTitle,
      examType: params.examType,
      questions: params.questions,
      userAnswers: params.userAnswers,
    }),
  });

  const graded = (await response.json()) as {
    overallScoreLabel?: string;
    numericScore?: number;
    bandBreakdown?: MockExamAttempt['bandBreakdown'];
    feedback?: string;
    mistakes?: MockExamAttempt['mistakes'];
    error?: string;
  };

  if (!response.ok || !graded.overallScoreLabel) {
    throw new Error(graded.error || 'Could not grade mock exam right now.');
  }

  const id = generateRecordId('EXM');
  const submittedAt = formatToday();
  const attempt: MockExamAttempt = {
    id,
    customerUid: params.customerUid,
    courseId: params.courseId,
    courseTitle: params.courseTitle.slice(0, 140),
    examType: params.examType,
    durationSeconds: Math.max(0, Math.round(params.durationSeconds)),
    questions: params.questions.slice(0, 30),
    userAnswers: params.userAnswers.slice(0, 30).map((a) => a.slice(0, 2500)),
    overallScoreLabel: graded.overallScoreLabel.slice(0, 60),
    numericScore: Math.max(0, Math.min(100, Math.round(graded.numericScore ?? 0))),
    bandBreakdown: (graded.bandBreakdown ?? []).slice(0, 8),
    feedback: (graded.feedback || 'Evaluated.').slice(0, 4000),
    mistakes: (graded.mistakes ?? []).slice(0, 30),
    submittedAt,
  };

  try {
    await setDoc(doc(db, 'mockExamAttempts', id), {
      ...attempt,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `mockExamAttempts/${id}`,
    );
  }

  return attempt;
}

export async function fetchCustomerMockAttempts(
  uid: string,
): Promise<MockExamAttempt[]> {
  const path = 'mockExamAttempts';
  try {
    const q = query(
      collection(db, path),
      where('customerUid', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as MockExamAttempt).reverse();
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ============================================================================
// Bug Reporting System (User-to-Admin)
// ============================================================================

export async function submitBugReport(
  params: {
    reporterUid: string;
    reporterName: string;
    reporterEmail: string;
    pageUrl: string;
    category: BugCategory;
    description: string;
    screenshotDataUrl: string;
  },
  recipientEmail: string,
): Promise<{
  report: BugReportRecord;
  emailDelivered: boolean;
}> {
  const id = generateRecordId('BUG');
  const submittedAt = formatToday();
  const cleanReport: BugReportRecord = {
    id,
    reporterUid: params.reporterUid || 'guest',
    reporterName: params.reporterName.trim().slice(0, 120) || 'Visitor',
    reporterEmail: params.reporterEmail.trim().slice(0, 160),
    pageUrl: params.pageUrl.trim().slice(0, 400) || '/',
    category: params.category,
    description: params.description.trim().slice(0, 3000),
    screenshotDataUrl: params.screenshotDataUrl.trim(),
    status: 'Open',
    adminNotes: '',
    submittedAt,
  };

  try {
    await setDoc(doc(db, 'bugReports', id), {
      ...cleanReport,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `bugReports/${id}`);
  }

  const notifyRes = await notifyAdminByEmail({
    id,
    name: cleanReport.reporterName,
    email: cleanReport.reporterEmail || recipientEmail,
    track: 'Bug Report',
    message: [
      `Category: ${cleanReport.category}`,
      `Page URL: ${cleanReport.pageUrl}`,
      `Screenshot Attached: ${cleanReport.screenshotDataUrl ? 'Yes' : 'No'}`,
      '',
      `Description:`,
      cleanReport.description,
    ].join('\n'),
    submittedAt,
    recipientEmail,
  });

  return {
    report: cleanReport,
    emailDelivered: notifyRes.emailDelivered,
  };
}

export async function fetchAllBugReportsAdmin(): Promise<BugReportRecord[]> {
  const path = 'bugReports';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as BugReportRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateBugReportAdmin(
  bugId: string,
  status: BugStatus,
  adminNotes: string,
): Promise<void> {
  const path = `bugReports/${bugId}`;
  try {
    await updateDoc(doc(db, 'bugReports', bugId), {
      status,
      adminNotes: adminNotes.trim().slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBugReportAdmin(bugId: string): Promise<void> {
  const path = `bugReports/${bugId}`;
  try {
    await deleteDoc(doc(db, 'bugReports', bugId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// Customer Orders (Buy Offers)
// ============================================================================

export async function createOrder(
  params: {
    customerUid: string;
    customerName: string;
    customerEmail: string;
    customerWhatsapp: string;
    offer: OfferItem;
    paymentMethod: OrderRecord['paymentMethod'];
    preferredSchedule: string;
    notes: string;
  },
  recipientEmail: string,
): Promise<{
  order: OrderRecord;
  emailDelivered: boolean;
  emailActivationPending: boolean;
}> {
  const id = generateRecordId('ORD');
  const submittedAt = formatToday();
  const path = `orders/${id}`;

  const cleanOrder: OrderRecord = {
    id,
    customerUid: params.customerUid,
    customerName: params.customerName.trim().slice(0, 120),
    customerEmail: params.customerEmail.trim().slice(0, 160),
    customerWhatsapp: params.customerWhatsapp.trim().slice(0, 32),
    offerId: params.offer.id,
    offerTitle: params.offer.title.slice(0, 140),
    deliveryMode: params.offer.deliveryMode,
    amountUsd:
      params.paymentMethod === 'Scholarship Fee Waiver'
        ? 0
        : Number(params.offer.priceUsd),
    paymentMethod: params.paymentMethod,
    preferredSchedule: params.preferredSchedule.trim().slice(0, 160),
    notes: params.notes.trim().slice(0, 2000),
    status: 'pending_confirmation',
    adminNotes: '',
    submittedAt,
  };

  try {
    await setDoc(doc(db, 'orders', id), {
      ...cleanOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  const emailSummary = [
    `New Offer Purchase / Enrollment`,
    `Offer: ${cleanOrder.offerTitle} ($${cleanOrder.amountUsd})`,
    `Delivery Mode: ${cleanOrder.deliveryMode}`,
    `Payment Method: ${cleanOrder.paymentMethod}`,
    `Customer WhatsApp: ${cleanOrder.customerWhatsapp || 'Not provided'}`,
    `Preferred Schedule: ${cleanOrder.preferredSchedule || 'Flexible'}`,
    `Notes: ${cleanOrder.notes || 'None'}`,
  ].join('\n');

  const emailResult = await notifyAdminByEmail({
    id,
    name: cleanOrder.customerName,
    email: cleanOrder.customerEmail,
    track: 'Offer Purchase',
    message: emailSummary,
    submittedAt,
    recipientEmail,
  });

  return {
    order: cleanOrder,
    emailDelivered: emailResult.emailDelivered,
    emailActivationPending: emailResult.emailActivationPending,
  };
}

export async function fetchCustomerOrders(uid: string): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('customerUid', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as OrderRecord).reverse();
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllOrdersAdmin(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as OrderRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderAdmin(
  orderId: string,
  status: OrderStatus,
  adminNotes: string,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      adminNotes: adminNotes.trim().slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelCustomerOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// 1-on-1 WhatsApp / Call & Custom Offer Requests
// ============================================================================

export async function createOfferRequest(
  params: {
    customerUid: string;
    customerName: string;
    customerEmail: string;
    whatsappNumber: string;
    requestType: OfferRequestRecord['requestType'];
    topic: OfferRequestRecord['topic'];
    preferredDate: string;
    preferredTime: string;
    timezone: string;
    budgetNote: string;
    details: string;
  },
  recipientEmail: string,
): Promise<{
  request: OfferRequestRecord;
  emailDelivered: boolean;
  emailActivationPending: boolean;
}> {
  const id = generateRecordId('REQ');
  const submittedAt = formatToday();
  const path = `offerRequests/${id}`;

  const cleanRequest: OfferRequestRecord = {
    id,
    customerUid: params.customerUid,
    customerName: params.customerName.trim().slice(0, 120),
    customerEmail: params.customerEmail.trim().slice(0, 160),
    whatsappNumber: params.whatsappNumber.trim().slice(0, 32),
    requestType: params.requestType,
    topic: params.topic,
    preferredDate: params.preferredDate.trim().slice(0, 40),
    preferredTime: params.preferredTime.trim().slice(0, 60),
    timezone: params.timezone.trim().slice(0, 60),
    budgetNote: params.budgetNote.trim().slice(0, 120),
    details: params.details.trim().slice(0, 2500),
    status: 'requested',
    adminResponse: '',
    meetingLink: '',
    submittedAt,
  };

  try {
    await setDoc(doc(db, 'offerRequests', id), {
      ...cleanRequest,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  const trackLabel =
    cleanRequest.requestType === 'Custom Offer Package'
      ? 'Custom Offer Request'
      : '1-on-1 WhatsApp / Call';

  const summary = [
    `Request Type: ${cleanRequest.requestType}`,
    `Topic: ${cleanRequest.topic}`,
    `WhatsApp Number: ${cleanRequest.whatsappNumber}`,
    `Preferred Slot: ${cleanRequest.preferredDate} at ${cleanRequest.preferredTime} (${cleanRequest.timezone})`,
    `Budget / Aid Note: ${cleanRequest.budgetNote || 'Standard'}`,
    '',
    `Agenda / Details:`,
    cleanRequest.details,
  ].join('\n');

  const emailResult = await notifyAdminByEmail({
    id,
    name: cleanRequest.customerName,
    email: cleanRequest.customerEmail,
    track: trackLabel,
    message: summary,
    submittedAt,
    recipientEmail,
  });

  return {
    request: cleanRequest,
    emailDelivered: emailResult.emailDelivered,
    emailActivationPending: emailResult.emailActivationPending,
  };
}

export async function fetchCustomerOfferRequests(
  uid: string,
): Promise<OfferRequestRecord[]> {
  const path = 'offerRequests';
  try {
    const q = query(
      collection(db, path),
      where('customerUid', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as OfferRequestRecord).reverse();
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllOfferRequestsAdmin(): Promise<OfferRequestRecord[]> {
  const path = 'offerRequests';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as OfferRequestRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOfferRequestAdmin(
  requestId: string,
  status: OfferRequestStatus,
  adminResponse: string,
  meetingLink: string,
): Promise<void> {
  const path = `offerRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'offerRequests', requestId), {
      status,
      adminResponse: adminResponse.trim().slice(0, 1000),
      meetingLink: meetingLink.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelCustomerOfferRequest(
  requestId: string,
): Promise<void> {
  const path = `offerRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'offerRequests', requestId), {
      status: 'declined',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
