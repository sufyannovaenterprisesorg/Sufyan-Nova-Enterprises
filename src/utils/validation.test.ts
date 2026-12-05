import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInquiryMailtoHref,
  buildWhatsAppHref,
  INQUIRY_LIMITS,
  validateInquiryForm,
  validateOfferEditor,
  validateOfferRequestForm,
  validateOrderCheckout,
} from './validation';

test('validateInquiryForm rejects empty required fields with clear messages', () => {
  const result = validateInquiryForm({
    name: ' ',
    email: '',
    track: 'University Admissions',
    message: 'short',
  });

  assert.equal(result.isValid, false);
  assert.ok(result.errors.name);
  assert.ok(result.errors.email);
  assert.ok(result.errors.message);
  assert.equal(result.errors.track, undefined);
});

test('validateInquiryForm rejects invalid email format and oversized fields', () => {
  const invalidEmail = validateInquiryForm({
    name: 'Amina Tariq',
    email: 'amina@invalid',
    track: 'Mentorship',
    message: 'Looking for scholarship essay mentorship for autumn intake.',
  });

  assert.equal(invalidEmail.isValid, false);
  assert.equal(invalidEmail.errors.email, 'Please enter a valid email address.');

  const tooLongMessage = validateInquiryForm({
    name: 'Amina Tariq',
    email: 'amina@university.edu',
    track: 'Mentorship',
    message: 'x'.repeat(INQUIRY_LIMITS.messageMax + 1),
  });

  assert.equal(tooLongMessage.isValid, false);
  assert.ok(tooLongMessage.errors.message);
});

test('validateInquiryForm accepts well-formed inquiry payloads', () => {
  const result = validateInquiryForm({
    name: 'Amina Tariq',
    email: 'amina.tariq@example.edu',
    track: 'Research Collaboration',
    message: 'Interested in collaborating on open-access neuroplasticity study guides.',
  });

  assert.equal(result.isValid, true);
  assert.deepEqual(result.errors, {});
});

test('buildInquiryMailtoHref produces encoded mailto URI with inquiry metadata', () => {
  const href = buildInquiryMailtoHref(
    'sufyan.novaenterprises.org@gmail.com',
    {
      name: 'Amina Tariq',
      email: 'amina@university.edu',
      track: 'University Admissions',
      message: 'Seeking guidance on Common App and MOI waivers.',
    },
    'SNE-12345',
  );

  assert.ok(href.startsWith('mailto:sufyan.novaenterprises.org%40gmail.com?'));
  assert.match(href, /subject=/);
  assert.match(href, /SNE-12345/);
  assert.match(href, /Common%20App/);
});

test('validateOrderCheckout validates WhatsApp format and accepts clean checkout', () => {
  const bad = validateOrderCheckout({
    customerName: 'A',
    customerWhatsapp: 'abc',
    paymentMethod: 'Card / Payment Link',
    preferredSchedule: 'Weekends',
    notes: 'Hello',
  });
  assert.equal(bad.isValid, false);
  assert.ok(bad.errors.customerName);
  assert.ok(bad.errors.customerWhatsapp);

  const ok = validateOrderCheckout({
    customerName: 'Zainab Malik',
    customerWhatsapp: '+92 300 5551234',
    paymentMethod: 'Scholarship Fee Waiver',
    preferredSchedule: 'Evenings PKT',
    notes: 'Applying for US fall intake.',
  });
  assert.equal(ok.isValid, true);
});

test('validateOfferRequestForm validates 1-on-1 WhatsApp / call requests', () => {
  const missing = validateOfferRequestForm({
    customerName: 'Bilal Khan',
    whatsappNumber: '123',
    requestType: '1-on-1 WhatsApp Session',
    topic: 'University Admissions',
    preferredDate: '',
    preferredTime: '',
    timezone: '',
    budgetNote: '',
    details: 'Too short',
  });
  assert.equal(missing.isValid, false);
  assert.ok(missing.errors.whatsappNumber);
  assert.ok(missing.errors.preferredDate);
  assert.ok(missing.errors.details);

  const valid = validateOfferRequestForm({
    customerName: 'Bilal Khan',
    whatsappNumber: '+92 345 1234567',
    requestType: '1-on-1 Video/Voice Call',
    topic: 'Scholarship & Fee Waiver',
    preferredDate: '2026-12-12',
    preferredTime: '18:00',
    timezone: 'PKT (UTC+5)',
    budgetNote: 'Fee waiver or student tier',
    details: 'Need help reviewing my Common App essays and MOI waiver letter.',
  });
  assert.equal(valid.isValid, true);
});

test('validateOfferEditor parses deliverables and blocks negative price', () => {
  const bad = validateOfferEditor({
    title: 'Test Offer',
    category: 'Admissions',
    deliveryMode: '1-on-1 Call',
    priceUsd: -5,
    billingLabel: 'One-time',
    duration: '1 hour',
    badge: '',
    summary: 'Valid summary description text here.',
    deliverablesText: 'Item 1',
  });
  assert.equal(bad.isValid, false);

  const good = validateOfferEditor({
    title: 'Essay Intensive',
    category: '1-on-1 Coaching',
    deliveryMode: '1-on-1 WhatsApp',
    priceUsd: 25,
    billingLabel: 'One-time',
    duration: '1 Week',
    badge: 'New',
    summary: 'Detailed essay feedback and 1-on-1 WhatsApp consultation.',
    deliverablesText: 'Outline review\n\nLine-by-line draft comments',
  });
  assert.equal(good.isValid, true);
  assert.deepEqual(good.deliverables, [
    'Outline review',
    'Line-by-line draft comments',
  ]);
});

test('buildWhatsAppHref strips formatting and blocks invalid short inputs', () => {
  assert.equal(buildWhatsAppHref('1234'), null);
  assert.equal(
    buildWhatsAppHref('+92 300-1234567', 'Hello Sufyan'),
    'https://wa.me/923001234567?text=Hello%20Sufyan',
  );
});
