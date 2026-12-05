import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_COURSES } from '../data/defaultCourses';
import type {
  CartItem,
  CustomerProfile,
  EnrollmentRecord,
  MockExamAttempt,
  PromoCoupon,
} from '../types';
import { filterCourses, parsePageFromPath } from './catalog';
import {
  calculateCartTotals,
  computeLessonProgress,
  isEnrollmentAccessible,
  summarizeMockScoreTrend,
  validateBugReportForm,
  validateStudentSignupForm,
} from './commerce';

const SAMPLE_CART: CartItem[] = [
  {
    id: 'course-ielts-mastery',
    kind: 'course',
    title: 'IELTS Mastery',
    category: 'IELTS',
    priceUsd: 40,
    originalPriceUsd: 65,
    feeWaiverAvailable: true,
    subtitle: 'Course',
  },
  {
    id: 'offer-whatsapp',
    kind: 'offer',
    title: '1-on-1 Session',
    category: '1-on-1 Coaching',
    priceUsd: 20,
    originalPriceUsd: 20,
    feeWaiverAvailable: false,
    subtitle: 'Offer',
  },
];

test('calculateCartTotals applies coupon scoped only to Courses correctly', () => {
  const coupon: PromoCoupon = {
    code: 'SCHOLAR50',
    discountPercent: 50,
    description: '50% off courses',
    appliesTo: 'Courses',
    active: true,
  };
  const totals = calculateCartTotals(SAMPLE_CART, coupon, false);
  assert.equal(totals.baseSubtotal, 60);
  assert.equal(totals.couponDiscountAmount, 20);
  assert.equal(totals.finalTotal, 40);
  assert.equal(totals.appliedCouponCode, 'SCHOLAR50');
});

test('calculateCartTotals applies fee waiver only to waiver-eligible items', () => {
  const totals = calculateCartTotals(SAMPLE_CART, null, true);
  assert.equal(totals.feeWaiverDiscountAmount, 40);
  assert.equal(totals.finalTotal, 20);
});

test('isEnrollmentAccessible blocks restricted student profiles immediately', () => {
  const enrollment: EnrollmentRecord = {
    id: 'ENR-1',
    customerUid: 'uid-1',
    customerName: 'Amina',
    customerEmail: 'amina@example.com',
    courseId: 'course-ielts-mastery',
    courseTitle: 'IELTS',
    courseCategory: 'IELTS',
    amountPaidUsd: 39,
    originalPriceUsd: 65,
    couponCode: '',
    feeWaiver: false,
    paymentMethod: 'Direct Checkout',
    receiptNote: '',
    completedLessons: [],
    status: 'active',
    enrolledAt: 'Dec 5, 2026',
  };

  const restrictedProfile: CustomerProfile = {
    uid: 'uid-1',
    name: 'Amina',
    email: 'amina@example.com',
    whatsapp: '',
    countryCity: 'Lahore',
    educationLevel: 'Undergraduate',
    targetGoal: 'IELTS Prep',
    role: 'student',
    restricted: true,
  };

  assert.equal(isEnrollmentAccessible(enrollment, restrictedProfile).allowed, false);
  assert.equal(
    isEnrollmentAccessible(enrollment, { ...restrictedProfile, restricted: false }).allowed,
    true,
  );
});

test('computeLessonProgress calculates bounded percentages cleanly', () => {
  assert.deepEqual(computeLessonProgress(['l1', 'l1', 'l2'], 4), {
    completedCount: 2,
    totalCount: 4,
    percent: 50,
  });
});

test('summarizeMockScoreTrend computes chronological points, best, and average', () => {
  const attempts: MockExamAttempt[] = [
    {
      id: 'att-2',
      customerUid: 'u1',
      courseId: 'course-ielts-mastery',
      courseTitle: 'IELTS Mastery',
      examType: 'IELTS',
      durationSeconds: 400,
      questions: [],
      userAnswers: [],
      overallScoreLabel: 'Band 8.0',
      numericScore: 88,
      bandBreakdown: [],
      feedback: 'Strong.',
      mistakes: [],
      submittedAt: 'Dec 5',
    },
    {
      id: 'att-1',
      customerUid: 'u1',
      courseId: 'course-ielts-mastery',
      courseTitle: 'IELTS Mastery',
      examType: 'IELTS',
      durationSeconds: 420,
      questions: [],
      userAnswers: [],
      overallScoreLabel: 'Band 7.0',
      numericScore: 76,
      bandBreakdown: [],
      feedback: 'Good.',
      mistakes: [],
      submittedAt: 'Dec 3',
    },
  ];

  const summary = summarizeMockScoreTrend(attempts);
  assert.equal(summary.totalAttempts, 2);
  assert.equal(summary.bestScore, 88);
  assert.equal(summary.averageScore, 82);
  assert.equal(summary.latestLabel, 'Band 8.0');
  assert.equal(summary.chartPoints[0].score, 76);
  assert.equal(summary.chartPoints[1].score, 88);
});

test('validateStudentSignupForm catches weak password and missing fields', () => {
  const bad = validateStudentSignupForm({
    name: 'A',
    email: 'not-an-email',
    password: '123',
    countryCity: '',
    educationLevel: '',
    targetGoal: '',
    whatsapp: 'abc',
  });
  assert.equal(bad.isValid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.password);
  assert.ok(bad.errors.countryCity);
  assert.ok(bad.errors.whatsapp);

  const ok = validateStudentSignupForm({
    name: 'Zara Tariq',
    email: 'zara@example.com',
    password: 'securePassword123',
    countryCity: 'Chakdara, Pakistan',
    educationLevel: 'High School',
    targetGoal: 'IELTS/DET Prep',
    whatsapp: '+92 300 5551234',
  });
  assert.equal(ok.isValid, true);
});

test('validateBugReportForm rejects invalid screenshots and short descriptions', () => {
  assert.equal(
    validateBugReportForm({
      pageUrl: '/courses',
      category: 'UI/Visual',
      description: 'short',
      screenshotDataUrl: '',
    }).isValid,
    false,
  );
  assert.equal(
    validateBugReportForm({
      pageUrl: '/courses',
      category: 'UI/Visual',
      description: 'Cart button overlaps subtitle on 390px viewport.',
      screenshotDataUrl: 'javascript:alert(1)',
    }).isValid,
    false,
  );
  assert.equal(
    validateBugReportForm({
      pageUrl: '/courses',
      category: 'UI/Visual',
      description: 'Cart button overlaps subtitle on 390px viewport.',
      screenshotDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
    }).isValid,
    true,
  );
});

test('filterCourses and parsePageFromPath handle courses, dashboard, and auth routes', () => {
  assert.equal(filterCourses(DEFAULT_COURSES, 'SAT').length, 1);
  assert.equal(parsePageFromPath('/courses'), 'courses');
  assert.equal(parsePageFromPath('/dashboard'), 'dashboard');
  assert.equal(parsePageFromPath('/auth'), 'auth');
});
