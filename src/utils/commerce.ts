import type {
  BugCategory,
  CartItem,
  CourseCategory,
  CourseLevel,
  CustomerProfile,
  EnrollmentRecord,
  MockExamAttempt,
  PromoCoupon,
} from '../types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_DIGITS_PATTERN = /^\+?[0-9\s\-()]{6,28}$/;
const BUG_SCREENSHOT_REGEX =
  /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;

export interface CartPricingSummary {
  originalSubtotal: number;
  baseSubtotal: number;
  couponDiscountAmount: number;
  feeWaiverDiscountAmount: number;
  finalTotal: number;
  appliedCouponCode: string | null;
}

function roundMoney(amount: number): number {
  return Math.max(0, Math.round(amount * 100) / 100);
}

export function calculateCartTotals(
  items: readonly CartItem[],
  coupon: PromoCoupon | null,
  applyFeeWaiver: boolean,
): CartPricingSummary {
  const originalSubtotal = roundMoney(
    items.reduce((sum, item) => sum + Math.max(item.originalPriceUsd, item.priceUsd), 0),
  );
  const baseSubtotal = roundMoney(
    items.reduce((sum, item) => sum + Math.max(0, item.priceUsd), 0),
  );

  if (applyFeeWaiver) {
    const waivableTotal = roundMoney(
      items.reduce(
        (sum, item) => sum + (item.feeWaiverAvailable ? Math.max(0, item.priceUsd) : 0),
        0,
      ),
    );
    const remaining = roundMoney(baseSubtotal - waivableTotal);
    return {
      originalSubtotal,
      baseSubtotal,
      couponDiscountAmount: 0,
      feeWaiverDiscountAmount: waivableTotal,
      finalTotal: remaining,
      appliedCouponCode: null,
    };
  }

  let couponDiscountAmount = 0;
  let appliedCouponCode: string | null = null;

  if (coupon && coupon.active && coupon.discountPercent > 0 && coupon.discountPercent <= 100) {
    const eligibleSubtotal = items.reduce((sum, item) => {
      if (coupon.appliesTo === 'All') {
        return sum + Math.max(0, item.priceUsd);
      }
      if (coupon.appliesTo === 'Courses' && item.kind === 'course') {
        return sum + Math.max(0, item.priceUsd);
      }
      if (coupon.appliesTo === 'Offers' && item.kind === 'offer') {
        return sum + Math.max(0, item.priceUsd);
      }
      return sum;
    }, 0);

    if (eligibleSubtotal > 0) {
      couponDiscountAmount = roundMoney(
        (eligibleSubtotal * coupon.discountPercent) / 100,
      );
      appliedCouponCode = coupon.code;
    }
  }

  const finalTotal = roundMoney(baseSubtotal - couponDiscountAmount);

  return {
    originalSubtotal,
    baseSubtotal,
    couponDiscountAmount,
    feeWaiverDiscountAmount: 0,
    finalTotal,
    appliedCouponCode,
  };
}

export function computeItemCheckoutPrice(
  item: CartItem,
  coupon: PromoCoupon | null,
  applyFeeWaiver: boolean,
): number {
  if (applyFeeWaiver && item.feeWaiverAvailable) {
    return 0;
  }
  if (coupon && coupon.active && coupon.discountPercent > 0) {
    const matchesScope =
      coupon.appliesTo === 'All' ||
      (coupon.appliesTo === 'Courses' && item.kind === 'course') ||
      (coupon.appliesTo === 'Offers' && item.kind === 'offer');
    if (matchesScope) {
      return roundMoney(item.priceUsd * (1 - coupon.discountPercent / 100));
    }
  }
  return roundMoney(item.priceUsd);
}

export function isEnrollmentAccessible(
  enrollment: EnrollmentRecord | null | undefined,
  profile: CustomerProfile | null | undefined,
): { allowed: boolean; reason?: string } {
  if (profile?.restricted) {
    return {
      allowed: false,
      reason: 'Your account is currently restricted by the administrator.',
    };
  }
  if (!enrollment) {
    return { allowed: false, reason: 'Course not enrolled.' };
  }
  if (enrollment.status === 'revoked') {
    return { allowed: false, reason: 'Enrollment access has been revoked.' };
  }
  if (enrollment.status !== 'active') {
    return {
      allowed: false,
      reason: 'Enrollment is pending confirmation by Sufyan Nova.',
    };
  }
  return { allowed: true };
}

export function computeLessonProgress(
  completedLessons: readonly string[],
  totalLessons: number,
): { completedCount: number; totalCount: number; percent: number } {
  const safeTotal = Math.max(0, totalLessons);
  const uniqueCompleted = new Set(completedLessons.filter(Boolean)).size;
  const boundedCompleted = Math.min(uniqueCompleted, safeTotal || uniqueCompleted);
  const percent =
    safeTotal > 0 ? Math.min(100, Math.round((boundedCompleted / safeTotal) * 100)) : 0;
  return {
    completedCount: boundedCompleted,
    totalCount: safeTotal,
    percent,
  };
}

export interface MockScoreChartPoint {
  id: string;
  label: string;
  score: number;
  scoreLabel: string;
  courseTitle: string;
  examType: CourseCategory;
}

export function summarizeMockScoreTrend(
  attempts: readonly MockExamAttempt[],
): {
  totalAttempts: number;
  bestScore: number;
  averageScore: number;
  latestLabel: string;
  chartPoints: MockScoreChartPoint[];
} {
  if (attempts.length === 0) {
    return {
      totalAttempts: 0,
      bestScore: 0,
      averageScore: 0,
      latestLabel: 'No attempts yet',
      chartPoints: [],
    };
  }

  // Oldest -> Newest for trend chart
  const chronological = [...attempts].reverse();
  const scores = chronological.map((a) => Math.max(0, Math.min(100, Math.round(a.numericScore))));
  const bestScore = Math.max(...scores);
  const averageScore = Math.round(
    scores.reduce((sum, s) => sum + s, 0) / scores.length,
  );
  const latest = attempts[0];

  const chartPoints: MockScoreChartPoint[] = chronological.map((a, idx) => ({
    id: a.id,
    label: `#${idx + 1} · ${a.submittedAt}`,
    score: Math.max(0, Math.min(100, Math.round(a.numericScore))),
    scoreLabel: a.overallScoreLabel,
    courseTitle: a.courseTitle,
    examType: a.examType,
  }));

  return {
    totalAttempts: attempts.length,
    bestScore,
    averageScore,
    latestLabel: latest.overallScoreLabel,
    chartPoints,
  };
}

export interface StudentSignupFormValues {
  name: string;
  email: string;
  password: string;
  countryCity: string;
  educationLevel: string;
  targetGoal: string;
  whatsapp: string;
}

export function validateStudentSignupForm(values: StudentSignupFormValues): {
  isValid: boolean;
  errors: Partial<Record<keyof StudentSignupFormValues, string>>;
} {
  const errors: Partial<Record<keyof StudentSignupFormValues, string>> = {};

  const name = values.name.trim();
  if (name.length < 2 || name.length > 120) {
    errors.name = 'Enter your full name (2–120 characters).';
  }

  const email = values.email.trim();
  if (!EMAIL_PATTERN.test(email) || email.length > 160) {
    errors.email = 'Enter a valid email address.';
  }

  if (values.password.length < 6 || values.password.length > 128) {
    errors.password = 'Password must be at least 6 characters.';
  }

  const countryCity = values.countryCity.trim();
  if (countryCity.length < 2 || countryCity.length > 120) {
    errors.countryCity = 'Enter your country and city (e.g. Pakistan / Chakdara).';
  }

  const educationLevel = values.educationLevel.trim();
  if (educationLevel.length < 2 || educationLevel.length > 80) {
    errors.educationLevel = 'Select your current education level.';
  }

  const targetGoal = values.targetGoal.trim();
  if (targetGoal.length < 2 || targetGoal.length > 240) {
    errors.targetGoal = 'Select or describe your primary learning goal.';
  }

  const whatsapp = values.whatsapp.trim();
  if (whatsapp && (!PHONE_DIGITS_PATTERN.test(whatsapp) || whatsapp.replace(/\D/g, '').length < 6)) {
    errors.whatsapp = 'Enter a valid WhatsApp number with country code or leave blank.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface BugReportFormValues {
  pageUrl: string;
  category: BugCategory;
  description: string;
  screenshotDataUrl: string;
}

const VALID_BUG_CATEGORIES: readonly BugCategory[] = [
  'UI/Visual',
  'Course/Exam',
  'Payment/Cart',
  'Account/Login',
  'Other',
];

export function validateBugReportForm(values: BugReportFormValues): {
  isValid: boolean;
  error?: string;
} {
  if (!VALID_BUG_CATEGORIES.includes(values.category)) {
    return { isValid: false, error: 'Choose a valid bug category.' };
  }
  const desc = values.description.trim();
  if (desc.length < 10 || desc.length > 3000) {
    return {
      isValid: false,
      error: 'Please describe the issue in 10–3000 characters.',
    };
  }
  if (!values.pageUrl.trim() || values.pageUrl.trim().length > 400) {
    return { isValid: false, error: 'Page URL is invalid.' };
  }
  const shot = values.screenshotDataUrl.trim();
  if (shot) {
    if (shot.length > 255000 || !BUG_SCREENSHOT_REGEX.test(shot)) {
      return {
        isValid: false,
        error: 'Screenshot must be a compressed PNG/JPEG/WebP image under 240 KB.',
      };
    }
  }
  return { isValid: true };
}

export interface CourseEditorValues {
  title: string;
  category: CourseCategory;
  level: CourseLevel;
  priceUsd: number;
  originalPriceUsd: number;
  discountLabel: string;
  badge: string;
  duration: string;
  summary: string;
  deliverablesText: string;
}

export function validateCourseEditor(values: CourseEditorValues): {
  isValid: boolean;
  error?: string;
  deliverables: string[];
} {
  if (values.title.trim().length < 3 || values.title.trim().length > 140) {
    return { isValid: false, error: 'Course title must be 3–140 characters.', deliverables: [] };
  }
  if (!Number.isFinite(values.priceUsd) || values.priceUsd < 0 || values.priceUsd > 50000) {
    return { isValid: false, error: 'Price must be between $0 and $50,000.', deliverables: [] };
  }
  if (
    !Number.isFinite(values.originalPriceUsd) ||
    values.originalPriceUsd < 0 ||
    values.originalPriceUsd > 50000
  ) {
    return {
      isValid: false,
      error: 'Original price must be between $0 and $50,000.',
      deliverables: [],
    };
  }
  if (values.duration.trim().length < 2 || values.duration.trim().length > 60) {
    return { isValid: false, error: 'Duration must be 2–60 characters.', deliverables: [] };
  }
  if (values.summary.trim().length < 10 || values.summary.trim().length > 500) {
    return { isValid: false, error: 'Summary must be 10–500 characters.', deliverables: [] };
  }

  const deliverables = values.deliverablesText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 12);

  if (deliverables.length < 1) {
    return { isValid: false, error: 'Add at least one deliverable line.', deliverables: [] };
  }

  return { isValid: true, deliverables };
}
