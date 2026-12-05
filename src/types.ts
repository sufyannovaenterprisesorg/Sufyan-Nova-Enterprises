export type PageId =
  | 'home'
  | 'research'
  | 'consultancy'
  | 'courses'
  | 'offers'
  | 'portfolio'
  | 'values'
  | 'contact'
  | 'dashboard'
  | 'portal'
  | 'auth'
  | 'admin';

export type SectionKey =
  | 'hero'
  | 'pillars'
  | 'values'
  | 'gallery'
  | 'publications'
  | 'contact';

export type WorkCategory = 'Research' | 'Student Guides' | 'Projects';

export type WorkFilterCategory = 'All' | WorkCategory;

export type ConsultancyTrack =
  | 'Research Collaboration'
  | 'University Admissions'
  | 'Mentorship';

export type OfferCategory =
  | 'Admissions'
  | 'Research'
  | '1-on-1 Coaching'
  | 'Resources';

export type OfferFilterCategory = 'All' | OfferCategory;

export type OfferDeliveryMode =
  | '1-on-1 WhatsApp'
  | '1-on-1 Call'
  | 'Async Review'
  | 'Cohort & Guide';

export type PaymentMethod =
  | 'Card / Payment Link'
  | 'Bank Transfer / JazzCash'
  | 'Scholarship Fee Waiver';

export type OrderStatus =
  | 'pending_confirmation'
  | 'confirmed'
  | 'scheduled'
  | 'completed'
  | 'cancelled';

export type OfferRequestType =
  | '1-on-1 WhatsApp Session'
  | '1-on-1 Video/Voice Call'
  | 'Custom Offer Package';

export type OfferRequestTopic =
  | 'University Admissions'
  | 'Research Collaboration'
  | 'Essay & Narrative'
  | 'Scholarship & Fee Waiver'
  | 'Custom Mentorship';

export type OfferRequestStatus =
  | 'requested'
  | 'approved'
  | 'scheduled'
  | 'completed'
  | 'declined';

export type CourseCategory = 'IELTS' | 'DET' | 'SAT' | 'Admissions' | 'Research';

export type CourseFilterCategory = 'All' | CourseCategory;

export type CourseLevel =
  | 'Beginner'
  | 'Intermediate'
  | 'Advanced'
  | 'All Levels';

export interface CourseModule {
  id: string;
  title: string;
  duration: string;
  summary: string;
  lessons: string[];
}

export interface CourseResource {
  id: string;
  title: string;
  format: 'PDF Guide' | 'Checklist' | 'Template' | 'Practice Set';
  summary: string;
  contentMarkdown: string;
}

export interface MockExamConfig {
  enabled: boolean;
  examType: CourseCategory;
  defaultDurationMinutes: number;
  targetScoreLabel: string;
}

export interface CourseItem {
  id: string;
  title: string;
  category: CourseCategory;
  level: CourseLevel;
  priceUsd: number;
  originalPriceUsd: number;
  discountLabel: string;
  badge: string;
  duration: string;
  summary: string;
  deliverables: string[];
  syllabusModules: CourseModule[];
  resources: CourseResource[];
  mockExamConfig: MockExamConfig;
  feeWaiverAvailable: boolean;
  active: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PromoCoupon {
  code: string;
  discountPercent: number;
  description: string;
  appliesTo: 'All' | 'Courses' | 'Offers';
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  id: string;
  kind: 'course' | 'offer';
  title: string;
  category: string;
  priceUsd: number;
  originalPriceUsd: number;
  feeWaiverAvailable: boolean;
  subtitle: string;
}

export type EnrollmentPaymentMethod =
  | 'Card / Payment Link'
  | 'Bank Transfer / JazzCash'
  | 'Scholarship Fee Waiver'
  | 'Direct Checkout';

export type EnrollmentStatus = 'active' | 'pending_review' | 'revoked';

export interface EnrollmentRecord {
  id: string;
  customerUid: string;
  customerName: string;
  customerEmail: string;
  courseId: string;
  courseTitle: string;
  courseCategory: CourseCategory;
  amountPaidUsd: number;
  originalPriceUsd: number;
  couponCode: string;
  feeWaiver: boolean;
  paymentMethod: EnrollmentPaymentMethod;
  receiptNote: string;
  completedLessons: string[];
  status: EnrollmentStatus;
  enrolledAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MockExamQuestion {
  id: string;
  section: string;
  prompt: string;
  questionType: 'mcq' | 'short_answer' | 'essay';
  options: string[];
  correctAnswerHint: string;
  points: number;
}

export interface MockExamBandItem {
  section: string;
  score: string;
  maxScore: string;
}

export interface MockExamMistake {
  questionPrompt: string;
  userAnswer: string;
  correctGuidance: string;
  explanation: string;
}

export interface MockExamAttempt {
  id: string;
  customerUid: string;
  courseId: string;
  courseTitle: string;
  examType: CourseCategory;
  durationSeconds: number;
  questions: MockExamQuestion[];
  userAnswers: string[];
  overallScoreLabel: string;
  numericScore: number;
  bandBreakdown: MockExamBandItem[];
  feedback: string;
  mistakes: MockExamMistake[];
  submittedAt: string;
  createdAt?: unknown;
}

export type BugCategory =
  | 'UI/Visual'
  | 'Course/Exam'
  | 'Payment/Cart'
  | 'Account/Login'
  | 'Other';

export type BugStatus = 'Open' | 'In Progress' | 'Resolved';

export interface BugReportRecord {
  id: string;
  reporterUid: string;
  reporterName: string;
  reporterEmail: string;
  pageUrl: string;
  category: BugCategory;
  description: string;
  screenshotDataUrl: string;
  status: BugStatus;
  adminNotes: string;
  submittedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OfferItem {
  id: string;
  title: string;
  category: OfferCategory;
  deliveryMode: OfferDeliveryMode;
  priceUsd: number;
  billingLabel: string;
  duration: string;
  badge: string;
  summary: string;
  deliverables: string[];
  feeWaiverAvailable: boolean;
  active: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CustomerProfile {
  uid: string;
  name: string;
  email: string;
  whatsapp: string;
  countryCity: string;
  educationLevel: string;
  academicLevel?: string;
  targetGoal: string;
  role: 'student' | 'admin';
  restricted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderRecord {
  id: string;
  customerUid: string;
  customerName: string;
  customerEmail: string;
  customerWhatsapp: string;
  offerId: string;
  offerTitle: string;
  deliveryMode: OfferDeliveryMode;
  amountUsd: number;
  paymentMethod: PaymentMethod;
  preferredSchedule: string;
  notes: string;
  status: OrderStatus;
  adminNotes: string;
  submittedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OfferRequestRecord {
  id: string;
  customerUid: string;
  customerName: string;
  customerEmail: string;
  whatsappNumber: string;
  requestType: OfferRequestType;
  topic: OfferRequestTopic;
  preferredDate: string;
  preferredTime: string;
  timezone: string;
  budgetNote: string;
  details: string;
  status: OfferRequestStatus;
  adminResponse: string;
  meetingLink: string;
  submittedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

export interface ThemePreset {
  id: string;
  name: string;
  primary: string;
  primaryHover: string;
  secondary: string;
}

export interface WorkItem {
  id: string;
  title: string;
  category: WorkCategory;
  domainTag: string;
  date: string;
  isoDate: string;
  readTime: string;
  metricLabel: string;
  summary: string;
  abstract: string;
  methodology: string;
  keyFindings: string[];
  citation: string;
  featuredOnHome?: boolean;
}

export interface CoreValueItem {
  id: string;
  number: string;
  title: string;
  description: string;
  iconKey: 'microscope' | 'globe' | 'compass' | 'layers' | 'shield';
}

export interface PortfolioInitiative {
  id: string;
  title: string;
  category: 'Leadership' | 'Curriculum' | 'Relief Logistics' | 'Distinctions';
  period: string;
  organization: string;
  impactMetric: string;
  summary: string;
  outcomes: string[];
  imageUrl?: string;
}

export interface ConsultancyProgram {
  id: string;
  track: ConsultancyTrack;
  title: string;
  audience: string;
  duration: string;
  description: string;
  deliverables: string[];
}

export interface GalleryItem {
  id: string;
  title: string;
  category: 'Research Blueprints' | 'Student Milestones' | 'Educational Resources';
  date: string;
  metric: string;
  imageUrl: string;
  caption: string;
  details: string;
}

export interface HeroMetric {
  value: string;
  label: string;
}

export interface ResearchFeatureCard {
  id: string;
  title: string;
  status: string;
  description: string;
  linkedWorkId?: string;
}

export interface ConsultancyServicePillar {
  id: string;
  title: string;
  description: string;
  track: ConsultancyTrack;
  tag: string;
}

export interface SiteConfig {
  brandName: string;
  founderName: string;
  themePresetId: string;
  whatsappNumber?: string;
  sectionOrder: SectionKey[];
  hiddenSections: SectionKey[];
  hero: {
    kicker: string;
    headline: string;
    subheadline: string;
    primaryCtaLabel: string;
    secondaryCtaLabel: string;
    studioImage: string;
    studioCaption: string;
    floatingChips: string[];
    metrics: HeroMetric[];
  };
  pillars: {
    sectionKicker: string;
    sectionTitle: string;
    sectionSubtitle: string;
    research: {
      kicker: string;
      title: string;
      description: string;
      imageUrl: string;
      topics: { label: string; metric: string }[];
    };
    consultancy: {
      kicker: string;
      title: string;
      description: string;
      imageUrl: string;
      proBonoStat: string;
      roadmapSteps: { phase: string; title: string; timing: string }[];
    };
    portfolio: {
      kicker: string;
      title: string;
      description: string;
      imageUrl: string;
      highlights: { index: string; title: string; metric: string }[];
    };
  };
  researchSection: {
    headline: string;
    intro: string;
    cards: ResearchFeatureCard[];
  };
  consultancySection: {
    headline: string;
    intro: string;
    services: ConsultancyServicePillar[];
  };
  portfolioSection: {
    headline: string;
    founderName: string;
    founderLocation: string;
    founderBio: string;
  };
  coreValuesHeader: {
    kicker: string;
    title: string;
    subtitle: string;
  };
  coreValues: CoreValueItem[];
  galleryHeader: {
    kicker: string;
    title: string;
    subtitle: string;
  };
  gallery: GalleryItem[];
  publicationsHeader: {
    kicker: string;
    title: string;
    subtitle: string;
  };
  publications: WorkItem[];
  consultancyPrograms: ConsultancyProgram[];
  portfolioInitiatives: PortfolioInitiative[];
  faqs?: FaqItem[];
  contact: {
    kicker: string;
    title: string;
    subtitle: string;
    email: string;
    responseWindow: string;
    equityNote: string;
  };
}

export interface InquiryFormValues {
  name: string;
  email: string;
  track: ConsultancyTrack;
  message: string;
}

export type InquiryFormErrors = Partial<Record<keyof InquiryFormValues, string>>;

export interface SubmittedInquiry extends InquiryFormValues {
  id: string;
  submittedAt: string;
  savedToDatabase?: boolean;
  emailDelivered?: boolean;
  emailActivationPending?: boolean;
}
