import { ArrowUpRight } from 'lucide-react';
import type { SiteConfig, WorkItem } from '../types';
import { EditableImage, EditableText } from './EditablePrimitives';
import { WorkFeedSection } from './WorkFeedSection';

interface ResearchPageProps {
  researchSection: SiteConfig['researchSection'];
  items: WorkItem[];
  heroImage: string;
  editMode: boolean;
  onUpdateResearchSection: (next: SiteConfig['researchSection']) => void;
  onUpdateHeroImage: (url: string) => void;
  onSelectItem: (item: WorkItem) => void;
  onRequestCollaboration: () => void;
}

export function ResearchPage({
  researchSection,
  items,
  heroImage,
  editMode,
  onUpdateResearchSection,
  onUpdateHeroImage,
  onSelectItem,
  onRequestCollaboration,
}: ResearchPageProps) {
  const researchCount = items.filter((item) => item.category === 'Research').length;

  return (
    <div className="pb-8">
      <section className="pb-12">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="font-editorial text-[clamp(2.15rem,3.8vw,3.25rem)] font-semibold leading-[1.08] tracking-tight text-[#0F172A] [text-wrap:balance] dark:text-[#F8FAFC]">
              <EditableText
                value={researchSection.headline}
                onChange={(val) =>
                  onUpdateResearchSection({ ...researchSection, headline: val })
                }
                editMode={editMode}
                multiline
                ariaLabel="Research section headline"
              />
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-[1.65] text-[#475569] dark:text-slate-300">
              <EditableText
                value={researchSection.intro}
                onChange={(val) =>
                  onUpdateResearchSection({ ...researchSection, intro: val })
                }
                editMode={editMode}
                multiline
                ariaLabel="Research section intro"
              />
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={onRequestCollaboration}
                className="inline-flex items-center justify-center rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0"
              >
                Propose Research Collaboration
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white p-2 shadow-sm dark:border-slate-800 dark:bg-[#111C2D]">
              <div className="h-full w-full overflow-hidden rounded-xl">
                <EditableImage
                  src={heroImage}
                  alt="Scientific microscopy and neurobiology diagrams"
                  onChange={onUpdateHeroImage}
                  editMode={editMode}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 divide-y divide-[#E5E2DC] border-y border-[#E5E2DC] sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-slate-800 dark:border-slate-800">
          <div className="py-5 sm:pr-6">
            <div className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums dark:text-[#F8FAFC]">
              0{researchCount}
            </div>
            <div className="mt-1 text-xs font-medium text-[#64748B] dark:text-slate-400">
              Featured Life-Science &amp; Public Health Inquiries
            </div>
          </div>
          <div className="py-5 sm:px-6">
            <div className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums dark:text-[#F8FAFC]">
              WHO · Stanford
            </div>
            <div className="mt-1 text-xs font-medium text-[#64748B] dark:text-slate-400">
              EIOS Surveillance &amp; Clinical Coursework
            </div>
          </div>
          <div className="py-5 sm:pl-6">
            <div className="font-mono text-2xl font-semibold text-[var(--accent-secondary)] tabular-nums">
              100% Open
            </div>
            <div className="mt-1 text-xs font-medium text-[#64748B] dark:text-slate-400">
              Visual Biology Blueprints &amp; Primers
            </div>
          </div>
        </div>
      </section>

      {/* Featured Research Cards */}
      <section aria-labelledby="featured-research-cards-heading" className="pb-14">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs font-medium tracking-wider text-[#475569] dark:text-slate-400">
              01 — FEATURED RESEARCH INQUIRIES
            </p>
            <h2
              id="featured-research-cards-heading"
              className="mt-2 font-editorial text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl dark:text-[#F8FAFC]"
            >
              Active Lines of Scientific Inquiry
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {researchSection.cards.map((card, idx) => {
            const linkedWork = card.linkedWorkId
              ? items.find((w) => w.id === card.linkedWorkId)
              : undefined;
            const formattedIdx = idx + 1 < 10 ? `0${idx + 1}` : String(idx + 1);

            return (
              <article
                key={card.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.05)] transition-colors duration-150 hover:border-[#D6D1C8] sm:p-7 dark:border-slate-800 dark:bg-[#111C2D] dark:hover:border-slate-700"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                    <span className="font-semibold text-[var(--accent-primary)]">
                      {formattedIdx}
                    </span>
                    <span className="font-medium text-[var(--accent-secondary)]">
                      <EditableText
                        value={card.status}
                        onChange={(val) => {
                          const nextCards = researchSection.cards.map((c) =>
                            c.id === card.id ? { ...c, status: val } : c,
                          );
                          onUpdateResearchSection({
                            ...researchSection,
                            cards: nextCards,
                          });
                        }}
                        editMode={editMode}
                        ariaLabel={`${card.title} status`}
                      />
                    </span>
                  </div>

                  <h3 className="mt-3 font-editorial text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                    <EditableText
                      value={card.title}
                      onChange={(val) => {
                        const nextCards = researchSection.cards.map((c) =>
                          c.id === card.id ? { ...c, title: val } : c,
                        );
                        onUpdateResearchSection({
                          ...researchSection,
                          cards: nextCards,
                        });
                      }}
                      editMode={editMode}
                      multiline
                      ariaLabel={`${card.title} title`}
                    />
                  </h3>

                  <p className="mt-3 text-sm leading-[1.65] text-[#475569] dark:text-slate-300">
                    <EditableText
                      value={card.description}
                      onChange={(val) => {
                        const nextCards = researchSection.cards.map((c) =>
                          c.id === card.id ? { ...c, description: val } : c,
                        );
                        onUpdateResearchSection({
                          ...researchSection,
                          cards: nextCards,
                        });
                      }}
                      editMode={editMode}
                      multiline
                      ariaLabel={`${card.title} description`}
                    />
                  </p>
                </div>

                {linkedWork && (
                  <div className="mt-6 border-t border-[#E5E2DC] pt-4 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => onSelectItem(linkedWork)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] transition-colors hover:text-[var(--accent-primary-hover)]"
                    >
                      <span>Read Methodology &amp; Findings</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <WorkFeedSection
        items={items}
        onSelectItem={onSelectItem}
        header={{
          kicker: '02 — ARCHIVE INDEX',
          title: 'Complete Publications & Open Resources',
          subtitle:
            'Search across neuroplasticity studies, WHO EIOS surveillance notes, Stanford behavioral syntheses, and open biology blueprints.',
        }}
        showSearch
        initialCategory="Research"
      />
    </div>
  );
}
