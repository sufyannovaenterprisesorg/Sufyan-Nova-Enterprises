import test from 'node:test';
import assert from 'node:assert/strict';
import type {
  GalleryItem,
  OfferItem,
  PortfolioInitiative,
  WorkItem,
} from '../types';
import {
  filterGalleryItems,
  filterOffers,
  filterPortfolioInitiatives,
  filterWorkItems,
  getCategoryCounts,
  getPathForPage,
  parsePageFromPath,
} from './catalog';

const SAMPLE_ITEMS: WorkItem[] = [
  {
    id: 'r1',
    title: 'Synaptic Plasticity in Adolescent Learning',
    category: 'Research',
    domainTag: 'Neuroplasticity',
    date: 'Nov 2026',
    isoDate: '2026-11-10',
    readTime: '9 min read',
    metricLabel: 'n = 148 trials',
    summary: 'Literature synthesis on spaced retrieval and consolidation.',
    abstract: 'Abstract',
    methodology: 'Systematic review',
    keyFindings: ['Finding 1'],
    citation: 'Khan, S. (2026)',
  },
  {
    id: 'g1',
    title: 'First-Generation Scholarship Playbook',
    category: 'Student Guides',
    domainTag: 'Admissions',
    date: 'Oct 2026',
    isoDate: '2026-10-04',
    readTime: '6 min read',
    metricLabel: '42-page guide',
    summary: 'Structured guide for full-need international applications.',
    abstract: 'Abstract',
    methodology: 'Framework',
    keyFindings: ['Finding 1'],
    citation: 'Khan, S. (2026)',
  },
  {
    id: 'p1',
    title: 'Rapid Relief Supply Routing Model',
    category: 'Projects',
    domainTag: 'Relief Logistics',
    date: 'Dec 2026',
    isoDate: '2026-12-01',
    readTime: '7 min read',
    metricLabel: '18 districts',
    summary: 'Cold-chain and medical dispatch coordination architecture.',
    abstract: 'Abstract',
    methodology: 'Field ops',
    keyFindings: ['Finding 1'],
    citation: 'Khan, S. (2026)',
  },
];

const SAMPLE_INITIATIVES: PortfolioInitiative[] = [
  {
    id: 'i1',
    title: 'Open Biology Curriculum',
    category: 'Curriculum',
    period: '2025 - 2026',
    organization: 'Sufyan Nova',
    impactMetric: '1,200+ learners',
    summary: 'Modular inquiry labs.',
    outcomes: ['Outcome A'],
  },
  {
    id: 'i2',
    title: 'District Flood Relief Coordination',
    category: 'Relief Logistics',
    period: '2025',
    organization: 'Civic Response',
    impactMetric: '4.2 tons',
    summary: 'Supply chain coordination.',
    outcomes: ['Outcome B'],
  },
];

const SAMPLE_GALLERY: GalleryItem[] = [
  {
    id: 'gal1',
    title: 'Microscopy Lab',
    category: 'Research Blueprints',
    date: 'Nov 2026',
    metric: '148 trials',
    imageUrl: '/test.jpg',
    caption: 'Caption',
    details: 'Details',
  },
  {
    id: 'gal2',
    title: 'Cohort Outcomes',
    category: 'Student Milestones',
    date: 'Oct 2026',
    metric: '85+ scholars',
    imageUrl: '/test2.jpg',
    caption: 'Caption 2',
    details: 'Details 2',
  },
];

const SAMPLE_OFFERS: OfferItem[] = [
  {
    id: 'off-1',
    title: '1-on-1 WhatsApp Clarity Call',
    category: '1-on-1 Coaching',
    deliveryMode: '1-on-1 WhatsApp',
    priceUsd: 19,
    billingLabel: 'Per Session',
    duration: '45 mins',
    badge: 'Popular',
    summary: 'Direct WhatsApp mentorship session.',
    deliverables: ['45 min voice session'],
    feeWaiverAvailable: true,
    active: true,
    sortOrder: 2,
  },
  {
    id: 'off-2',
    title: 'Hidden Offer Draft',
    category: 'Research',
    deliveryMode: 'Cohort & Guide',
    priceUsd: 59,
    billingLabel: 'Draft',
    duration: '4 weeks',
    badge: '',
    summary: 'Unpublished research cohort.',
    deliverables: ['Matrix review'],
    feeWaiverAvailable: false,
    active: false,
    sortOrder: 1,
  },
];

test('filterWorkItems filters by category and sorts newest first', () => {
  const all = filterWorkItems(SAMPLE_ITEMS, 'All');
  assert.deepEqual(
    all.map((i) => i.id),
    ['p1', 'r1', 'g1'],
  );

  const researchOnly = filterWorkItems(SAMPLE_ITEMS, 'Research');
  assert.equal(researchOnly.length, 1);
  assert.equal(researchOnly[0]?.id, 'r1');
});

test('filterWorkItems filters by search query across title and domainTag', () => {
  const byTag = filterWorkItems(SAMPLE_ITEMS, 'All', 'neuroplasticity');
  assert.equal(byTag.length, 1);
  assert.equal(byTag[0]?.id, 'r1');

  const noMatch = filterWorkItems(SAMPLE_ITEMS, 'Student Guides', 'logistics');
  assert.equal(noMatch.length, 0);
});

test('getCategoryCounts computes exact totals per category', () => {
  const counts = getCategoryCounts(SAMPLE_ITEMS);
  assert.deepEqual(counts, {
    All: 3,
    Research: 1,
    'Student Guides': 1,
    Projects: 1,
  });
});

test('filterGalleryItems filters gallery cards by category', () => {
  assert.equal(filterGalleryItems(SAMPLE_GALLERY, 'All').length, 2);
  assert.equal(
    filterGalleryItems(SAMPLE_GALLERY, 'Research Blueprints').length,
    1,
  );
});

test('filterPortfolioInitiatives filters by category', () => {
  assert.equal(filterPortfolioInitiatives(SAMPLE_INITIATIVES, 'All').length, 2);
  assert.equal(
    filterPortfolioInitiatives(SAMPLE_INITIATIVES, 'Curriculum').length,
    1,
  );
});

test('filterOffers excludes inactive offers for public views and filters by category/query', () => {
  assert.equal(filterOffers(SAMPLE_OFFERS, 'All').length, 1);
  assert.equal(filterOffers(SAMPLE_OFFERS, 'All', '', true).length, 2);
  assert.equal(filterOffers(SAMPLE_OFFERS, '1-on-1 Coaching', 'whatsapp').length, 1);
  assert.equal(filterOffers(SAMPLE_OFFERS, 'Research').length, 0);
});

test('route parsing and formatting handle valid and unknown paths', () => {
  assert.equal(parsePageFromPath('/'), 'home');
  assert.equal(parsePageFromPath('/research'), 'research');
  assert.equal(parsePageFromPath('/consultancy/'), 'consultancy');
  assert.equal(parsePageFromPath('/offers'), 'offers');
  assert.equal(parsePageFromPath('/portal'), 'portal');
  assert.equal(parsePageFromPath('/admin'), 'admin');
  assert.equal(parsePageFromPath('/values'), 'values');
  assert.equal(parsePageFromPath('/contact'), 'contact');
  assert.equal(parsePageFromPath('/unknown-path'), 'home');
  assert.equal(getPathForPage('home'), '/');
  assert.equal(getPathForPage('portfolio'), '/portfolio');
  assert.equal(getPathForPage('portal'), '/portal');
  assert.equal(getPathForPage('admin'), '/admin');
});
