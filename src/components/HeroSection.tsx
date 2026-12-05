import { ArrowRight } from 'lucide-react';
import type { PageId, SiteConfig } from '../types';
import { EditableImage, EditableText } from './EditablePrimitives';

interface HeroSectionProps {
  hero: SiteConfig['hero'];
  editMode: boolean;
  onUpdateHero: (patch: Partial<SiteConfig['hero']>) => void;
  onNavigate: (page: PageId) => void;
}

export function HeroSection({
  hero,
  editMode,
  onUpdateHero,
  onNavigate,
}: HeroSectionProps) {
  return (
    <section className="pb-16 sm:pb-20">
      <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Editorial Typography Column */}
        <div className="flex flex-col justify-center lg:col-span-7">
          <h1 className="font-editorial text-[clamp(2.5rem,4.8vw,4.35rem)] font-semibold leading-[1.06] tracking-tight text-[#0F172A] [text-wrap:balance] dark:text-[#F8FAFC]">
            <EditableText
              value={hero.headline}
              onChange={(val) => onUpdateHero({ headline: val })}
              editMode={editMode}
              multiline
              ariaLabel="Hero headline"
            />
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-[1.65] text-[#475569] sm:text-lg dark:text-slate-300">
            <EditableText
              value={hero.subheadline}
              onChange={(val) => onUpdateHero({ subheadline: val })}
              editMode={editMode}
              multiline
              ariaLabel="Hero subheadline"
            />
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={() => onNavigate('research')}
              className="cta-tactile inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-[var(--accent-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] whitespace-nowrap shrink-0"
            >
              <span>{hero.primaryCtaLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('courses')}
              className="cta-tactile inline-flex items-center gap-2 rounded-lg border border-[#E5E2DC] bg-white px-5 py-3 text-sm font-semibold text-[#0F172A] shadow-xs transition-colors duration-150 hover:border-[#D6D1C8] hover:bg-[#F8F7F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] dark:border-slate-700 dark:bg-[#111C2D] dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <span>Explore Courses &amp; Mocks</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('consultancy')}
              className="cta-tactile inline-flex items-center gap-2 rounded-lg border border-[#E5E2DC] bg-white px-5 py-3 text-sm font-semibold text-[#0F172A] shadow-xs transition-colors duration-150 hover:border-[#D6D1C8] hover:bg-[#F8F7F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] dark:border-slate-700 dark:bg-[#111C2D] dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <span>{hero.secondaryCtaLabel}</span>
            </button>
          </div>
        </div>

        {/* Layered Studio Visual + Scientific Neural Wave Vector Accent */}
        <div className="lg:col-span-5">
          <div className="relative h-full min-h-[340px] overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white p-3 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.12)] dark:border-slate-800 dark:bg-[#111C2D]">
            {/* Subtle Neural & Scientific Wave SVG Frame Accent */}
            <svg
              viewBox="0 0 400 110"
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 right-0 left-0 z-0 h-28 w-full opacity-25 dark:opacity-30"
            >
              <path
                d="M0 60 Q 80 15, 160 58 T 320 52 T 400 40"
                fill="none"
                stroke="var(--accent-primary)"
                strokeWidth="1.5"
              />
              <path
                d="M0 78 Q 100 35, 200 72 T 400 62"
                fill="none"
                stroke="var(--accent-secondary)"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
            </svg>

            <div className="relative z-10 h-full min-h-[316px] overflow-hidden rounded-xl">
              <EditableImage
                src={hero.studioImage}
                alt="Sufyan Nova Research and Mentorship Studio workspace"
                onChange={(nextUrl) => onUpdateHero({ studioImage: nextUrl })}
                editMode={editMode}
                loading="eager"
                className="h-full w-full object-cover"
              />

              {/* Measured Gradient Scrim for Glassmorphism Studio Caption */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F172A]/90 via-[#0F172A]/55 to-transparent p-5 pt-14 text-white">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-amber-300">
                  {hero.floatingChips.map((chip, idx) => (
                    <span key={chip} className="inline-flex items-center gap-2">
                      {idx > 0 && <span aria-hidden="true">·</span>}
                      <span>{chip}</span>
                    </span>
                  ))}
                </div>
                <p className="mt-1.5 text-xs font-medium text-slate-200">
                  <EditableText
                    value={hero.studioCaption}
                    onChange={(val) => onUpdateHero({ studioCaption: val })}
                    editMode={editMode}
                    ariaLabel="Studio caption"
                  />
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full-width Quantitative Metrics Strip */}
      <div className="mt-12 grid grid-cols-2 divide-y divide-[#E5E2DC] border-y border-[#E5E2DC] sm:grid-cols-4 sm:divide-x sm:divide-y-0 dark:divide-slate-800 dark:border-slate-800">
        {hero.metrics.map((metric, idx) => {
          const isHighlight = idx === 2;
          return (
            <div
              key={metric.label}
              className="py-5 pr-4 sm:px-6 sm:py-6 first:pl-0 last:pr-0"
            >
              <div
                className={`font-mono text-2xl font-semibold tabular-nums ${
                  isHighlight
                    ? 'text-[var(--accent-secondary)]'
                    : 'text-[#0F172A] dark:text-[#F8FAFC]'
                }`}
              >
                {metric.value}
              </div>
              <div className="mt-1 text-xs font-medium text-[#475569] dark:text-slate-400">
                {metric.label}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
