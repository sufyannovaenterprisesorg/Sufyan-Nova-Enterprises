import { MapPin } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { PortfolioInitiative, SiteConfig } from '../types';
import { filterPortfolioInitiatives } from '../utils/catalog';
import { EditableImage, EditableText } from './EditablePrimitives';

interface PortfolioPageProps {
  portfolioSection: SiteConfig['portfolioSection'];
  initiatives: PortfolioInitiative[];
  founderPortrait: string;
  editMode: boolean;
  onUpdatePortfolioSection: (next: SiteConfig['portfolioSection']) => void;
  onUpdatePortrait: (url: string) => void;
  onBookGuidance: () => void;
}

const PORTFOLIO_FILTERS: ('All' | PortfolioInitiative['category'])[] = [
  'All',
  'Leadership',
  'Curriculum',
  'Relief Logistics',
  'Distinctions',
];

export function PortfolioPage({
  portfolioSection,
  initiatives,
  founderPortrait,
  editMode,
  onUpdatePortfolioSection,
  onUpdatePortrait,
  onBookGuidance,
}: PortfolioPageProps) {
  const [category, setCategory] =
    useState<'All' | PortfolioInitiative['category']>('All');

  const filteredInitiatives = useMemo(
    () => filterPortfolioInitiatives(initiatives, category),
    [initiatives, category],
  );

  return (
    <div className="pb-16">
      <section className="pb-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-medium text-[var(--accent-primary)]">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                ABOUT {portfolioSection.founderName.toUpperCase()} ·{' '}
                {portfolioSection.founderLocation.toUpperCase()}
              </span>
            </div>

            <h1 className="mt-3 font-editorial text-[clamp(2.15rem,3.8vw,3.25rem)] font-semibold leading-[1.08] tracking-tight text-[#0F172A] [text-wrap:balance] dark:text-[#F8FAFC]">
              <EditableText
                value={portfolioSection.headline}
                onChange={(val) =>
                  onUpdatePortfolioSection({
                    ...portfolioSection,
                    headline: val,
                  })
                }
                editMode={editMode}
                multiline
                ariaLabel="Portfolio headline"
              />
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-[1.65] text-[#475569] dark:text-slate-300">
              <EditableText
                value={portfolioSection.founderBio}
                onChange={(val) =>
                  onUpdatePortfolioSection({
                    ...portfolioSection,
                    founderBio: val,
                  })
                }
                editMode={editMode}
                multiline
                ariaLabel="Founder biography"
              />
            </p>

            <div
              role="group"
              aria-label="Filter portfolio initiatives"
              className="mt-6 inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E5E2DC] bg-white p-1 dark:border-slate-800 dark:bg-[#111C2D]"
            >
              {PORTFOLIO_FILTERS.map((filter) => {
                const isActive = category === filter;
                return (
                  <button
                    key={filter}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setCategory(filter)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {filter}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white p-2 shadow-sm dark:border-slate-800 dark:bg-[#111C2D]">
              <div className="h-full w-full overflow-hidden rounded-xl">
                <EditableImage
                  src={founderPortrait}
                  alt="Editorial portrait of founder Sufyan Khan"
                  onChange={onUpdatePortrait}
                  editMode={editMode}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-6" aria-label="Featured portfolio and leadership projects">
        <div className="border-t border-[#E5E2DC] pt-8 dark:border-slate-800">
          <p className="font-mono text-xs font-medium tracking-wider text-[#475569] dark:text-slate-400">
            FEATURED PORTFOLIO &amp; LEADERSHIP PROJECTS
          </p>
        </div>

        {filteredInitiatives.map((item, idx) => (
          <article
            key={item.id}
            className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.05)] sm:p-8 dark:border-slate-800 dark:bg-[#111C2D]"
          >
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-4">
                {item.imageUrl && (
                  <div className="mb-4 aspect-[16/10] overflow-hidden rounded-xl border border-[#E5E2DC] dark:border-slate-800">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
                <div className="font-mono text-xs font-medium text-[var(--accent-primary)]">
                  0{idx + 1} · {item.category}
                </div>
                <div className="mt-1.5 font-mono text-xs text-[#64748B] tabular-nums dark:text-slate-400">
                  {item.period} · {item.organization}
                </div>
                <div className="mt-3 border-t border-[#E5E2DC] pt-3 font-mono text-sm font-semibold text-[var(--accent-secondary)] tabular-nums dark:border-slate-800">
                  {item.impactMetric}
                </div>
              </div>

              <div className="lg:col-span-8">
                <h2 className="font-editorial text-xl font-semibold tracking-tight text-[#0F172A] sm:text-2xl dark:text-[#F8FAFC]">
                  {item.title}
                </h2>
                <p className="mt-3 text-sm leading-[1.65] text-[#475569] sm:text-[15px] dark:text-slate-300">
                  {item.summary}
                </p>

                <ul className="mt-5 space-y-2 border-t border-[#E5E2DC] pt-4 text-sm text-[#334155] dark:border-slate-800 dark:text-slate-300">
                  {item.outcomes.map((outcome) => (
                    <li key={outcome} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]"
                      />
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        ))}
      </section>

      <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:p-8 dark:border-slate-800 dark:bg-[#111C2D]">
        <div>
          <h3 className="font-editorial text-xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            Collaborate on Research, Education, or Field Systems
          </h3>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Open to institutional partnerships, curriculum design, and student scholarship mentorship.
          </p>
        </div>
        <button
          type="button"
          onClick={onBookGuidance}
          className="inline-flex items-center justify-center rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0"
        >
          Schedule Discussion
        </button>
      </div>
    </div>
  );
}
