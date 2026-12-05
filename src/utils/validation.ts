import type {
  ConsultancyTrack,
  InquiryFormErrors,
  InquiryFormValues,
  OfferCategory,
  OfferDeliveryMode,
  OfferRequestTopic,
  OfferRequestType,
  PaymentMethod,
} from '../types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_DIGITS_PATTERN = /^\+?[0-9\s\-()]{6,28}$/;

export const INQUIRY_LIMITS = {
  nameMin: 2,
  nameMax: 120,
  emailMin: 5,
  emailMax: 160,
  messageMin: 15,
  messageMax: 3000,
} as const;

const VALID_TRACKS: readonly ConsultancyTrack[] = [
  'Research Collaboration',
  'University Admissions',
  'Mentorship',
];

export function validateInquiryForm(values: InquiryFormValues): {
  isValid: boolean;
  errors: InquiryFormErrors;
} {
  const errors: InquiryFormErrors = {};

  const trimmedName = values.name.trim();
  if (!trimmedName) {
    errors.name = 'Please enter your full name.';
  } else if (trimmedName.length < INQUIRY_LIMITS.nameMin) {
    errors.name = `Name must be at least ${INQUIRY_LIMITS.nameMin} characters.`;
  } else if (trimmedName.length > INQUIRY_LIMITS.nameMax) {
    errors.name = `Name must be ${INQUIRY_LIMITS.nameMax} characters or fewer.`;
  }

  const trimmedEmail = values.email.trim();
  if (!trimmedEmail) {
    errors.email = 'Please enter your email address.';
  } else if (
    trimmedEmail.length < INQUIRY_LIMITS.emailMin ||
    trimmedEmail.length > INQUIRY_LIMITS.emailMax ||
    !EMAIL_PATTERN.test(trimmedEmail)
  ) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!VALID_TRACKS.includes(values.track)) {
    errors.track = 'Please select an inquiry track.';
  }

  const trimmedMessage = values.message.trim();
  if (!trimmedMessage) {
    errors.message = 'Please include a brief overview of your goals or inquiry.';
  } else if (trimmedMessage.length < INQUIRY_LIMITS.messageMin) {
    errors.message = `Please share at least ${INQUIRY_LIMITS.messageMin} characters so we can prepare effectively.`;
  } else if (trimmedMessage.length > INQUIRY_LIMITS.messageMax) {
    errors.message = `Message must be ${INQUIRY_LIMITS.messageMax} characters or fewer.`;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function buildInquiryMailtoHref(
  recipientEmail: string,
  values: InquiryFormValues,
  referenceId?: string,
): string {
  const subject = `[Sufyan Nova Inquiry] ${values.track} — ${values.name.trim()}`;
  const bodyLines = [
    `Name: ${values.name.trim()}`,
    `Reply-To Email: ${values.email.trim()}`,
    `Track: ${values.track}`,
    ...(referenceId ? [`Reference ID: ${referenceId}`] : []),
    '',
    'Message:',
    values.message.trim(),
  ];
  return `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
}

export interface OrderCheckoutValues {
  customerName: string;
  customerWhatsapp: string;
  paymentMethod: PaymentMethod;
  preferredSchedule: string;
  notes: string;
}

export function validateOrderCheckout(values: OrderCheckoutValues): {
  isValid: boolean;
  errors: Partial<Record<keyof OrderCheckoutValues, string>>;
} {
  const errors: Partial<Record<keyof OrderCheckoutValues, string>> = {};
  const name = values.customerName.trim();
  if (name.length < 2 || name.length > 120) {
    errors.customerName = 'Please enter your full name (2–120 characters).';
  }

  const whatsapp = values.customerWhatsapp.trim();
  if (whatsapp && !PHONE_DIGITS_PATTERN.test(whatsapp)) {
    errors.customerWhatsapp =
      'Enter a valid WhatsApp number with country code (e.g. +92 300 1234567).';
  }

  if (values.preferredSchedule.trim().length > 160) {
    errors.preferredSchedule = 'Schedule note must be 160 characters or fewer.';
  }

  if (values.notes.trim().length > 2000) {
    errors.notes = 'Order notes must be 2000 characters or fewer.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface OfferRequestFormValues {
  customerName: string;
  whatsappNumber: string;
  requestType: OfferRequestType;
  topic: OfferRequestTopic;
  preferredDate: string;
  preferredTime: string;
  timezone: string;
  budgetNote: string;
  details: string;
}

export function validateOfferRequestForm(values: OfferRequestFormValues): {
  isValid: boolean;
  errors: Partial<Record<keyof OfferRequestFormValues, string>>;
} {
  const errors: Partial<Record<keyof OfferRequestFormValues, string>> = {};

  if (values.customerName.trim().length < 2 || values.customerName.trim().length > 120) {
    errors.customerName = 'Please enter your full name.';
  }

  const wa = values.whatsappNumber.trim();
  if (!wa || !PHONE_DIGITS_PATTERN.test(wa) || wa.replace(/\D/g, '').length < 6) {
    errors.whatsappNumber = 'Please enter a valid WhatsApp number with country code.';
  }

  if (values.preferredDate.trim().length < 4 || values.preferredDate.trim().length > 40) {
    errors.preferredDate = 'Select or enter a preferred date.';
  }

  if (values.preferredTime.trim().length < 2 || values.preferredTime.trim().length > 60) {
    errors.preferredTime = 'Enter a preferred time window.';
  }

  if (values.timezone.trim().length < 2 || values.timezone.trim().length > 60) {
    errors.timezone = 'Specify your timezone (e.g. PKT, EST, UTC).';
  }

  if (values.details.trim().length < 10 || values.details.trim().length > 2500) {
    errors.details = 'Please describe your goals or call agenda (at least 10 characters).';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface OfferEditorValues {
  title: string;
  category: OfferCategory;
  deliveryMode: OfferDeliveryMode;
  priceUsd: number;
  billingLabel: string;
  duration: string;
  badge: string;
  summary: string;
  deliverablesText: string;
}

export function validateOfferEditor(values: OfferEditorValues): {
  isValid: boolean;
  error?: string;
  deliverables: string[];
} {
  const title = values.title.trim();
  if (title.length < 3 || title.length > 140) {
    return { isValid: false, error: 'Offer title must be 3–140 characters.', deliverables: [] };
  }
  if (!Number.isFinite(values.priceUsd) || values.priceUsd < 0 || values.priceUsd > 50000) {
    return { isValid: false, error: 'Price must be between $0 and $50,000.', deliverables: [] };
  }
  if (values.billingLabel.trim().length < 2 || values.billingLabel.trim().length > 60) {
    return { isValid: false, error: 'Billing label must be 2–60 characters.', deliverables: [] };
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

export function buildWhatsAppHref(rawNumber: string, prefillText = ''): string | null {
  const digits = rawNumber.replace(/[^\d]/g, '');
  if (digits.length < 7 || digits.length > 16) {
    return null;
  }
  const encoded = prefillText.trim()
    ? `?text=${encodeURIComponent(prefillText.trim())}`
    : '';
  return `https://wa.me/${digits}${encoded}`;
}
