import { ArrowUpRight, BookOpen, Compass, FlaskConical } from 'lucide-react';
import { useState } from 'react';
import type { PageId, SiteConfig } from '../types';
import { EditableImage, EditableText } from './EditablePrimitives';

interface PillarsBentoProps {
  pillars: SiteConfig['pillars'];
  editMode: boolean;
  onUpdatePillars: (nextPillars: SiteConfig['pillars']) => void;
  onNavigate: (page: PageId) => void;
}

export function PillarsBento({
  pillars,
  editMode,
  onUpdatePillars,
  onNavigate,
}: PillarsBentoProps) {
  const [activeTopicIndex, setActiveTopicIndex] = useState(0);
  const [activeRoadmapIndex, setActiveRoadmapIndex] = useState(0);

  return (
    <section aria-labelledby="pillars-heading" className="border-t border-[#E5E2DC] py-16 dark:border-slate-800">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-medium tracking-wider text-[#475569] dark:text-slate-400">
            <EditableText
              value={pillars.sectionKicker}
              onChange={(val) =>
                onUpdatePillars({ ...pillars, sectionKicker: val })
              }
              editMode={editMode}
              ariaLabel="Pillars section kicker"
            />
          </p>
          <h2
            id="pillars-heading"
            className="mt-2 font-editorial text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl dark:text-[#F8FAFC]"
          >
            <EditableText
              value={pillars.sectionTitle}
              onChange={(val) =>
                onUpdatePillars({ ...pillars, sectionTitle: val })
              }
              editMode={editMode}
              ariaLabel="Pillars section title"
            />
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-[#475569] dark:text-slate-400">
          <EditableText
            value={pillars.sectionSubtitle}
            onChange={(val) =>
              onUpdatePillars({ ...pillars, sectionSubtitle: val })
            }
            editMode={editMode}
            multiline
            ariaLabel="Pillars section subtitle"
          />
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Pillar 1: Research Platform (Wide 2-col card with microscopy visual + interactive topic diagram) */}
        <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_2px_14px_-4px_rgba(15,23,42,0.06)] transition-colors duration-150 hover:border-[#D6D1C8] md:col-span-2 dark:border-slate-800 dark:bg-[#111C2D] dark:hover:border-slate-700">
          <div className="grid grid-cols-1 gap-6 p-7 sm:grid-cols-12">
            <div className="flex flex-col justify-between sm:col-span-7">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <span className="font-mono text-xs font-medium text-[var(--accent-primary)]">
                    {pillars.research.kicker}
                  </span>
                  <FlaskConical
                    className="h-4 w-4 text-[#64748B] dark:text-slate-400"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                </div>

                <h3 className="mt-3 font-editorial text-xl font-semibold tracking-tight text-[#0F172A] sm:text-2xl dark:text-[#F8FAFC]">
                  <EditableText
                    value={pillars.research.title}
                    onChange={(val) =>
                      onUpdatePillars({
                        ...pillars,
                        research: { ...pillars.research, title: val },
                      })
                    }
                    editMode={editMode}
                    multiline
                    ariaLabel="Research pillar title"
                  />
                </h3>

                <p className="mt-3 text-sm leading-[1.65] text-[#475569] dark:text-slate-300">
                  <EditableText
                    value={pillars.research.description}
                    onChange={(val) =>
                      onUpdatePillars({
                        ...pillars,
                        research: { ...pillars.research, description: val },
                      })
                    }
                    editMode={editMode}
                    multiline
                    ariaLabel="Research pillar description"
                  />
                </p>
              </div>

              {/* Interactive Research-Topic Preview Diagram */}
              <div className="mt-6 border-t border-[#E5E2DC] pt-4 dark:border-slate-800">
                <div className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                  Interactive Research Tracks
                </div>
                <div className="space-y-1.5">
                  {pillars.research.topics.map((topic, idx) => {
                    const isSelected = activeTopicIndex === idx;
                    return (
                      <button
                        key={topic.label}
                        type="button"
                        onClick={() => setActiveTopicIndex(idx)}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                          isSelected
                            ? 'bg-[#F8F7F4] font-semibold text-[#0F172A] dark:bg-slate-800/80 dark:text-white'
                            : 'text-[#475569] hover:bg-[#F8F7F4]/60 dark:text-slate-400 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSelected
                                ? 'bg-[var(--accent-primary)]'
                                : 'bg-[#CBD5E1] dark:bg-slate-600'
                            }`}
                          />
                          <span>{topic.label}</span>
                        </span>
                        <span className="font-mono text-[11px] text-[var(--accent-primary)]">
                          {topic.metric}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 sm:col-span-5">
              <div className="aspect-[4/3] overflow-hidden rounded-xl border border-[#E5E2DC] dark:border-slate-800">
                <EditableImage
                  src={pillars.research.imageUrl}
                  alt="Scientific optical microscopy and neural biology diagrams"
                  onChange={(url) =>
                    onUpdatePillars({
                      ...pillars,
                      research: { ...pillars.research, imageUrl: url },
                    })
                  }
                  editMode={editMode}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E2DC] pt-3 dark:border-slate-800">
                <span className="font-mono text-[11px] text-[#64748B] whitespace-nowrap dark:text-slate-400">
                  {pillars.research.topics[activeTopicIndex]?.metric}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('research')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] transition-colors hover:text-[var(--accent-primary-hover)] whitespace-nowrap shrink-0"
                >
                  <span>Explore Archive</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </article>

        {/* Pillar 2: Student Consultancy (Library visual + Interactive Roadmap) */}
        <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white p-7 shadow-[0_2px_14px_-4px_rgba(15,23,42,0.06)] transition-colors duration-150 hover:border-[#D6D1C8] dark:border-slate-800 dark:bg-[#111C2D] dark:hover:border-slate-700">
          <div>
            <div className="aspect-[4/3] overflow-hidden rounded-xl border border-[#E5E2DC] dark:border-slate-800">
              <EditableImage
                src={pillars.consultancy.imageUrl}
                alt="Sunlit university library reading hall architecture"
                onChange={(url) =>
                  onUpdatePillars({
                    ...pillars,
                    consultancy: { ...pillars.consultancy, imageUrl: url },
                  })
                }
                editMode={editMode}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="mt-5 flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-medium text-[var(--accent-primary)]">
                {pillars.consultancy.kicker}
              </span>
              <Compass
                className="h-4 w-4 text-[#64748B] dark:text-slate-400"
                strokeWidth={1.6}
                aria-hidden="true"
              />
            </div>

            <h3 className="mt-2 font-editorial text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              <EditableText
                value={pillars.consultancy.title}
                onChange={(val) =>
                  onUpdatePillars({
                    ...pillars,
                    consultancy: { ...pillars.consultancy, title: val },
                  })
                }
                editMode={editMode}
                multiline
                ariaLabel="Consultancy pillar title"
              />
            </h3>

            <p className="mt-2.5 text-sm leading-[1.65] text-[#475569] dark:text-slate-300">
              <EditableText
                value={pillars.consultancy.description}
                onChange={(val) =>
                  onUpdatePillars({
                    ...pillars,
                    consultancy: { ...pillars.consultancy, description: val },
                  })
                }
                editMode={editMode}
                multiline
                ariaLabel="Consultancy pillar description"
              />
            </p>

            {/* Interactive Admissions & Scholarship Roadmap Timeline */}
            <div className="mt-5 border-t border-[#E5E2DC] pt-4 dark:border-slate-800">
              <div className="mb-2.5 flex items-center justify-between gap-2 font-mono text-[11px]">
                <span className="text-[#64748B] whitespace-nowrap dark:text-slate-400">
                  Roadmap
                </span>
                <span className="font-semibold text-[var(--accent-secondary)] whitespace-nowrap">
                  {pillars.consultancy.proBonoStat}
                </span>
              </div>

              <div className="space-y-1.5">
                {pillars.consultancy.roadmapSteps.map((step, idx) => {
                  const isActive = activeRoadmapIndex === idx;
                  return (
                    <button
                      key={step.phase}
                      type="button"
                      onClick={() => setActiveRoadmapIndex(idx)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                        isActive
                          ? 'bg-[#F8F7F4] font-semibold text-[#0F172A] dark:bg-slate-800/80 dark:text-white'
                          : 'text-[#475569] hover:bg-[#F8F7F4]/60 dark:text-slate-400 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <span className="truncate">
                        <span className="mr-2 font-mono text-[11px] text-[var(--accent-primary)]">
                          {step.phase}
                        </span>
                        {step.title}
                      </span>
                      <span className="font-mono text-[11px] text-[#64748B] whitespace-nowrap shrink-0 dark:text-slate-400">
                        {step.timing}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-5 border-t border-[#E5E2DC] pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() => onNavigate('consultancy')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] transition-colors hover:text-[var(--accent-primary-hover)]"
            >
              <span>Explore Consultancy Tracks</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </article>

        {/* Pillar 3: Founder's Portfolio (Portrait Frame + Highlights) */}
        <article className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white p-7 shadow-[0_2px_14px_-4px_rgba(15,23,42,0.06)] transition-colors duration-150 hover:border-[#D6D1C8] md:col-span-3 dark:border-slate-800 dark:bg-[#111C2D] dark:hover:border-slate-700">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-4">
              <div className="aspect-[4/3] overflow-hidden rounded-xl border border-[#E5E2DC] dark:border-slate-800">
                <EditableImage
                  src={pillars.portfolio.imageUrl}
                  alt="Editorial portrait of founder Sufyan Khan in research study"
                  onChange={(url) =>
                    onUpdatePillars({
                      ...pillars,
                      portfolio: { ...pillars.portfolio, imageUrl: url },
                    })
                  }
                  editMode={editMode}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-8">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-medium text-[var(--accent-primary)]">
                  {pillars.portfolio.kicker}
                </span>
                <BookOpen
                  className="h-4 w-4 text-[#64748B] dark:text-slate-400"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              </div>

              <h3 className="mt-3 font-editorial text-xl font-semibold tracking-tight text-[#0F172A] sm:text-2xl dark:text-[#F8FAFC]">
                <EditableText
                  value={pillars.portfolio.title}
                  onChange={(val) =>
                    onUpdatePillars({
                      ...pillars,
                      portfolio: { ...pillars.portfolio, title: val },
                    })
                  }
                  editMode={editMode}
                  multiline
                  ariaLabel="Founder portfolio title"
                />
              </h3>

              <p className="mt-2.5 max-w-2xl text-sm leading-[1.65] text-[#475569] dark:text-slate-300">
                <EditableText
                  value={pillars.portfolio.description}
                  onChange={(val) =>
                    onUpdatePillars({
                      ...pillars,
                      portfolio: { ...pillars.portfolio, description: val },
                    })
                  }
                  editMode={editMode}
                  multiline
                  ariaLabel="Founder portfolio description"
                />
              </p>

              <div className="mt-6 grid grid-cols-2 divide-y divide-[#E5E2DC] border-t border-[#E5E2DC] pt-4 sm:grid-cols-4 sm:divide-x sm:divide-y-0 dark:divide-slate-800 dark:border-slate-800">
                {pillars.portfolio.highlights.map((item) => (
                  <div
                    key={item.index}
                    className="py-2 pr-3 sm:px-4 sm:py-1 first:pl-0 last:pr-0"
                  >
                    <div className="font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                      {item.index}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {item.title}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-[var(--accent-secondary)]">
                      {item.metric}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => onNavigate('portfolio')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] transition-colors hover:text-[var(--accent-primary-hover)]"
                >
                  <span>Inspect Full Founder&apos;s Portfolio</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
