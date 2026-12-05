import {
  BookOpen,
  Check,
  FileText,
  GraduationCap,
  Layers,
  Search,
  ShoppingBag,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  CartItem,
  CourseFilterCategory,
  CourseItem,
  OfferItem,
  OfferRequestType,
  PageId,
} from '../types';
import { filterCourses } from '../utils/catalog';
import { OffersCatalogView } from './OffersCatalogView';

interface CoursesPageProps {
  courses: CourseItem[];
  offers: OfferItem[];
  enrolledCourseIds: Set<string>;
  cartItemIds: Set<string>;
  onAddToCart: (item: CartItem) => void;
  onBuyNow: (item: CartItem) => void;
  onSelectOfferToBuy: (offer: OfferItem) => void;
  onRequestCall: (type?: OfferRequestType) => void;
  onOpenAiAdvisor: (starterPrompt?: string) => void;
  onNavigate: (page: PageId) => void;
}

const CATEGORIES: CourseFilterCategory[] = [
  'All',
  'IELTS',
  'DET',
  'SAT',
  'Admissions',
  'Research',
];

export function CoursesPage({
  courses,
  offers,
  enrolledCourseIds,
  cartItemIds,
  onAddToCart,
  onBuyNow,
  onSelectOfferToBuy,
  onRequestCall,
  onOpenAiAdvisor,
  onNavigate,
}: CoursesPageProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<CourseFilterCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewCourse, setPreviewCourse] = useState<CourseItem | null>(null);

  const visibleCourses = useMemo(
    () => filterCourses(courses, selectedCategory, searchQuery, false),
    [courses, selectedCategory, searchQuery],
  );

  const toCartCourseItem = (course: CourseItem): CartItem => ({
    id: course.id,
    kind: 'course',
    title: course.title,
    category: course.category,
    priceUsd: course.priceUsd,
    originalPriceUsd: course.originalPriceUsd,
    feeWaiverAvailable: course.feeWaiverAvailable,
    subtitle: `${course.duration} · Study Vault + AI Mocks`,
  });

  return (
    <div className="space-y-14 pb-16">
      {/* Header Showcase */}
      <section className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-xs sm:p-10 dark:border-slate-800 dark:bg-[#111C2D]">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-primary)]">
              COURSES &amp; AI MOCK EXAM VAULT
            </p>
            <h1 className="mt-2 font-editorial text-[clamp(2rem,3.8vw,3.1rem)] font-semibold leading-[1.08] tracking-tight text-[#0F172A] [text-wrap:balance] dark:text-[#F8FAFC]">
              Structured Prep Courses, Study Notes &amp; Unlimited AI Mock Exams.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-[1.65] text-[#475569] sm:text-base dark:text-slate-300">
              Every enrolled course unlocks your private Study Vault with downloadable guides, syllabus tracking, and unlimited Gemini-graded mock assessments for IELTS, DET, SAT, Global Admissions, and Scientific Research.
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-5 lg:col-span-4 dark:border-slate-800 dark:bg-[#0B111E]">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-secondary)]">
              Scholar Equity &amp; Coupons
            </div>
            <p className="text-xs leading-relaxed text-[#475569] dark:text-slate-300">
              Apply coupon <strong className="font-mono text-[#0F172A] dark:text-white">NOVA25</strong> or{' '}
              <strong className="font-mono text-[#0F172A] dark:text-white">SCHOLAR50</strong> inside the Cart Drawer, or activate a Scholarship Fee Waiver if eligible.
            </p>
            <button
              type="button"
              onClick={() =>
                onOpenAiAdvisor(
                  'Which course (IELTS, DET, SAT, Admissions, or Research) matches my goals right now?',
                )
              }
              className="cta-tactile inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-gray-50 dark:border-slate-700 dark:bg-[#111C2D] dark:text-white"
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>Ask Nova AI Course Advisor</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="mt-8 flex flex-col gap-4 border-t border-[#E5E2DC] pt-6 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'border border-[#E5E2DC] bg-[#F8F7F4] text-[#475569] hover:text-[#0F172A] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search IELTS, DET, SAT..."
              aria-label="Search courses"
              className="w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] py-2 pr-3 pl-9 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[var(--accent-primary)] focus:outline-none dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
            />
          </div>
        </div>
      </section>

      {/* 3-Column Uniform Courses Grid */}
      <section>
        {visibleCourses.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-12 text-center dark:border-slate-800 dark:bg-[#111C2D]">
            <p className="text-sm font-medium text-[#475569] dark:text-slate-300">
              No courses matched your current filter. Try clearing the search box.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleCourses.map((course) => {
              const isEnrolled = enrolledCourseIds.has(course.id);
              const inCart = cartItemIds.has(course.id);
              const totalLessons = course.syllabusModules.reduce(
                (acc, m) => acc + m.lessons.length,
                0,
              );

              return (
                <article
                  key={course.id}
                  className="card-lift flex flex-col justify-between rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#111C2D]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                        {course.category} · {course.level}
                      </span>
                      {course.badge && (
                        <span className="font-mono text-[11px] font-medium text-[var(--accent-secondary)]">
                          {course.badge}
                        </span>
                      )}
                    </div>

                    <h2 className="mt-2.5 font-editorial text-xl font-semibold leading-snug text-[#0F172A] dark:text-white">
                      {course.title}
                    </h2>

                    <div className="mt-3 flex items-baseline gap-2.5 border-y border-[#E5E2DC] py-3 dark:border-slate-800">
                      <span className="font-mono text-2xl font-bold tabular-nums text-[#0F172A] dark:text-white">
                        {course.priceUsd === 0 ? 'Free' : `$${course.priceUsd}`}
                      </span>
                      {course.originalPriceUsd > course.priceUsd && (
                        <span className="font-mono text-xs text-[#64748B] line-through tabular-nums">
                          ${course.originalPriceUsd}
                        </span>
                      )}
                      {course.discountLabel && (
                        <span className="ml-auto font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                          {course.discountLabel}
                        </span>
                      )}
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                      {course.summary}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-4 font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                        {course.syllabusModules.length} Modules ({totalLessons} Lessons)
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Timer className="h-3.5 w-3.5 text-[var(--accent-secondary)]" aria-hidden="true" />
                        AI Mocks
                      </span>
                    </div>

                    <ul className="mt-4 space-y-1.5 border-t border-[#E5E2DC] pt-3 text-xs text-[#334155] dark:border-slate-800 dark:text-slate-300">
                      {course.deliverables.slice(0, 3).map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <Check
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 space-y-2.5 border-t border-[#E5E2DC] pt-4 dark:border-slate-800">
                    {isEnrolled ? (
                      <button
                        type="button"
                        onClick={() => onNavigate('dashboard')}
                        className="cta-tactile inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <GraduationCap className="h-4 w-4" aria-hidden="true" />
                        <span>Enrolled · Open Study Vault</span>
                      </button>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => onAddToCart(toCartCourseItem(course))}
                          className={`cta-tactile inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
                            inCart
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]'
                              : 'border-[#E5E2DC] bg-[#F8F7F4] text-[#0F172A] hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
                          }`}
                        >
                          <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{inCart ? 'In Cart' : 'Add to Cart'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onBuyNow(toCartCourseItem(course))}
                          className="cta-tactile inline-flex items-center justify-center rounded-lg bg-[var(--accent-primary)] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                        >
                          Enroll Now
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setPreviewCourse(course)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold text-[#475569] hover:text-[var(--accent-primary)] dark:text-slate-400"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Preview Syllabus &amp; Study Vault</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Curated 1-on-1 Coaching & Mentorship Offers */}
      <section className="border-t border-[#E5E2DC] pt-12 dark:border-slate-800">
        <OffersCatalogView
          offers={offers}
          onSelectOfferToBuy={onSelectOfferToBuy}
          onRequestCustomOrCall={onRequestCall}
          onAskAiAboutOffer={(title) =>
            onOpenAiAdvisor(`Tell me more about "${title}" and how it pairs with your courses.`)
          }
        />
      </section>

      {/* Syllabus Preview Modal */}
      {previewCourse && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Syllabus preview for ${previewCourse.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0F172A]/65 p-4 backdrop-blur-xs"
          onClick={() => setPreviewCourse(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-2xl sm:p-8 dark:border-slate-800 dark:bg-[#111C2D]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                  {previewCourse.category} · SYLLABUS PREVIEW
                </p>
                <h3 className="mt-1 font-editorial text-2xl font-semibold text-[#0F172A] dark:text-white">
                  {previewCourse.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewCourse(null)}
                aria-label="Close syllabus preview"
                className="rounded-lg border border-[#E5E2DC] p-1.5 text-[#64748B] hover:bg-[#F8F7F4] dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
              {previewCourse.summary}
            </p>

            <div className="mt-6 space-y-3">
              <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                Course Modules ({previewCourse.syllabusModules.length})
              </h4>
              {previewCourse.syllabusModules.map((mod) => (
                <div
                  key={mod.id}
                  className="rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-4 dark:border-slate-800 dark:bg-[#0B111E]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-[#0F172A] dark:text-white">
                      {mod.title}
                    </div>
                    <span className="font-mono text-[11px] text-[var(--accent-primary)]">
                      {mod.duration}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569] dark:text-slate-300">
                    {mod.summary}
                  </p>
                  <ul className="mt-2.5 space-y-1 text-xs text-[#64748B] dark:text-slate-400">
                    {mod.lessons.map((lesson) => (
                      <li key={lesson}>• {lesson}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {previewCourse.resources.length > 0 && (
              <div className="mt-6">
                <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                  Included Study Vault Files
                </h4>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {previewCourse.resources.map((res) => (
                    <div
                      key={res.id}
                      className="flex items-start gap-2 rounded-lg border border-[#E5E2DC] p-3 text-xs dark:border-slate-800"
                    >
                      <FileText
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                        aria-hidden="true"
                      />
                      <div>
                        <div className="font-semibold text-[#0F172A] dark:text-white">
                          {res.title}
                        </div>
                        <div className="font-mono text-[10px] text-[#64748B] dark:text-slate-400">
                          {res.format}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[#E5E2DC] pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setPreviewCourse(null)}
                className="rounded-lg border border-[#E5E2DC] px-4 py-2 text-xs font-medium text-[#475569] dark:border-slate-700 dark:text-slate-300"
              >
                Close
              </button>
              {!enrolledCourseIds.has(previewCourse.id) && (
                <button
                  type="button"
                  onClick={() => {
                    onBuyNow(toCartCourseItem(previewCourse));
                    setPreviewCourse(null);
                  }}
                  className="cta-tactile rounded-lg bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                >
                  Enroll Now (${previewCourse.priceUsd})
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
