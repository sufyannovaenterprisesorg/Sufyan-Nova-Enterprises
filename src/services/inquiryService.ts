import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { ConsultancyTrack, InquiryFormValues } from '../types';

export type InquiryStatus = 'new' | 'reviewed' | 'replied';

export interface StoredInquiry {
  id: string;
  name: string;
  email: string;
  track: ConsultancyTrack;
  message: string;
  status: InquiryStatus;
  submittedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InquirySubmissionResult {
  id: string;
  submittedAt: string;
  savedToDatabase: boolean;
  emailDelivered: boolean;
  emailActivationPending?: boolean;
  deliveryReason?: string;
}

const RECIPIENT_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function generateInquiryId(): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `SNE-${Date.now()}-${rand}`;
}

export async function tryBrowserFormSubmitRelay(
  recipientEmail: string,
  payload: {
    id: string;
    name: string;
    email: string;
    track: string;
    message: string;
    submittedAt: string;
  },
): Promise<{
  delivered: boolean;
  activationPending?: boolean;
  reason?: string;
}> {
  const cleanRecipient = recipientEmail.trim();
  if (!RECIPIENT_EMAIL_PATTERN.test(cleanRecipient)) {
    return { delivered: false, reason: 'invalid_recipient' };
  }

  try {
    const response = await fetch(
      `https://formsubmit.co/ajax/${encodeURIComponent(cleanRecipient)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: payload.name,
          email: payload.email,
          _replyto: payload.email,
          _subject: `[Sufyan Nova] ${payload.track} — ${payload.name}`,
          track: payload.track,
          referenceId: payload.id,
          submittedAt: payload.submittedAt,
          message: payload.message,
          _template: 'table',
        }),
      },
    );

    if (!response.ok) {
      return { delivered: false, reason: `relay_http_${response.status}` };
    }

    const data = (await response.json()) as {
      success?: boolean | string;
      message?: string;
    };

    const succeeded = data.success === true || data.success === 'true';
    const msg = (data.message ?? '').toLowerCase();

    if (msg.includes('activat')) {
      return {
        delivered: false,
        activationPending: true,
        reason: 'formsubmit_activation_required',
      };
    }

    if (succeeded) {
      return { delivered: true };
    }

    return { delivered: false, reason: 'relay_rejected' };
  } catch {
    return { delivered: false, reason: 'relay_network_error' };
  }
}

export async function notifyAdminByEmail(payload: {
  id: string;
  name: string;
  email: string;
  track: string;
  message: string;
  submittedAt: string;
  recipientEmail?: string;
}): Promise<{
  emailDelivered: boolean;
  emailActivationPending: boolean;
  deliveryReason?: string;
}> {
  const targetEmail =
    payload.recipientEmail?.trim() || 'sufyan.novaenterprises.org@gmail.com';
  let emailDelivered = false;
  let emailActivationPending = false;
  let deliveryReason: string | undefined;

  try {
    const response = await fetch('/api/inquiries/notify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...payload,
        recipientEmail: targetEmail,
      }),
    });

    if (response.ok) {
      const data = (await response.json()) as {
        delivered?: boolean;
        reason?: string;
      };
      emailDelivered = Boolean(data.delivered);
      deliveryReason = data.reason;
    } else {
      deliveryReason = 'email_endpoint_unavailable';
    }
  } catch {
    deliveryReason = 'email_endpoint_unavailable';
  }

  if (!emailDelivered) {
    const relayResult = await tryBrowserFormSubmitRelay(targetEmail, payload);
    emailDelivered = relayResult.delivered;
    emailActivationPending = Boolean(relayResult.activationPending);
    if (relayResult.reason) {
      deliveryReason = relayResult.reason;
    }
  }

  return {
    emailDelivered,
    emailActivationPending,
    deliveryReason,
  };
}

export async function submitInquiry(
  values: InquiryFormValues,
  recipientEmail = 'sufyan.novaenterprises.org@gmail.com',
): Promise<InquirySubmissionResult> {
  const id = generateInquiryId();
  const submittedAt = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const cleanPayload = {
    id,
    name: values.name.trim(),
    email: values.email.trim(),
    track: values.track,
    message: values.message.trim(),
    status: 'new' as const,
    submittedAt,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'inquiries', id), cleanPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `inquiries/${id}`);
  }

  const emailResult = await notifyAdminByEmail({
    id,
    name: cleanPayload.name,
    email: cleanPayload.email,
    track: cleanPayload.track,
    message: cleanPayload.message,
    submittedAt,
    recipientEmail,
  });

  return {
    id,
    submittedAt,
    savedToDatabase: true,
    emailDelivered: emailResult.emailDelivered,
    emailActivationPending: emailResult.emailActivationPending,
    deliveryReason: emailResult.deliveryReason,
  };
}

export async function fetchFounderInquiries(): Promise<StoredInquiry[]> {
  const path = 'inquiries';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => d.data() as StoredInquiry);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateFounderInquiryStatus(
  id: string,
  status: InquiryStatus,
): Promise<void> {
  const path = `inquiries/${id}`;
  try {
    await updateDoc(doc(db, 'inquiries', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFounderInquiry(id: string): Promise<void> {
  const path = `inquiries/${id}`;
  try {
    await deleteDoc(doc(db, 'inquiries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
