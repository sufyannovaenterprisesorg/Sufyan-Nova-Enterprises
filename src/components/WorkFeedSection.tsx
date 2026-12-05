import { ArrowUpRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { SiteConfig, WorkFilterCategory, WorkItem } from '../types';
import { filterWorkItems, getCategoryCounts } from '../utils/catalog';
import { EditableText } from './EditablePrimitives';

interface WorkFeedSectionProps {
  items: WorkItem[];
  onSelectItem: (item: WorkItem) => void;
  header?: SiteConfig['publicationsHeader'];
  onUpdateHeader?: (patch: Partial<SiteConfig['publicationsHeader']>) => void;
  editMode?: boolean;
  showSearch?: boolean;
  initialCategory?: WorkFilterCategory;
}

const CATEGORIES: WorkFilterCategory[] = [
  'All',
  'Research',
  'Student Guides',
  'Projects',
];

export function WorkFeedSection({
  items,
  onSelectItem,
  header = {
    kicker: '04 — ARCHIVE & OUTPUT',
    title: 'Featured Work & Publications',
    subtitle:
      'Filterable archive of independent studies, open student guides, and field systems. Select any entry for full abstract and methodology.',
  },
  onUpdateHeader,
  editMode = false,
  showSearch = false,
  initialCategory = 'All',
}: WorkFeedSectionProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<WorkFilterCategory>(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');

  const counts = useMemo(() => getCategoryCounts(items), [items]);
  const filteredItems = useMemo(
    () => filterWorkItems(items, selectedCategory, searchQuery),
    [items, selectedCategory, searchQuery],
  );

  return (
    <section
      aria-labelledby="publications-heading"
      className="border-t border-[#E5E2DC] py-16 dark:border-slate-800"
    >
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-xs font-medium tracking-wider text-[#475569] dark:text-slate-400">
            {onUpdateHeader ? (
              <EditableText
                value={header.kicker}
                onChange={(val) => onUpdateHeader({ kicker: val })}
                editMode={editMode}
                ariaLabel="Publications kicker"
              />
            ) : (
              header.kicker
            )}
          </p>
          <h2
            id="publications-heading"
            className="mt-2 font-editorial text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl dark:text-[#F8FAFC]"
          >
            {onUpdateHeader ? (
              <EditableText
                value={header.title}
                onChange={(val) => onUpdateHeader({ title: val })}
                editMode={editMode}
                ariaLabel="Publications title"
              />
            ) : (
              header.title
            )}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569] dark:text-slate-400">
            {onUpdateHeader ? (
              <EditableText
                value={header.subtitle}
                onChange={(val) => onUpdateHeader({ subtitle: val })}
                editMode={editMode}
                multiline
                ariaLabel="Publications subtitle"
              />
            ) : (
              header.subtitle
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Filter publications by category"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E5E2DC] bg-white p-1 dark:border-slate-800 dark:bg-[#111C2D]"
          >
            {CATEGORIES.map((category) => {
              const isActive = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setSelectedCategory(category)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <span>{category}</span>
                  <span className="font-mono text-[11px] opacity-80 tabular-nums">
                    {counts[category]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {showSearch && (
        <div className="mb-6">
          <label htmlFor="archive-search" className="sr-only">
            Search publications and guides
          </label>
          <div className="relative max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B] dark:text-slate-400"
              aria-hidden="true"
            />
            <input
              id="archive-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by topic, neuroplasticity, admissions..."
              className="w-full rounded-lg border border-[#E5E2DC] bg-white py-2.5 pr-4 pl-10 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[var(--accent-primary)] focus:outline-none dark:border-slate-800 dark:bg-[#111C2D] dark:text-[#F8FAFC]"
            />
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_2px_14px_-4px_rgba(15,23,42,0.05)] dark:border-slate-800 dark:bg-[#111C2D]">
        <div className="hidden grid-cols-12 gap-4 border-b border-[#E5E2DC] px-6 py-3 font-mono text-[11px] font-medium uppercase tracking-wider text-[#64748B] md:grid dark:border-slate-800 dark:text-slate-400">
          <div className="col-span-6">Title &amp; Summary</div>
          <div className="col-span-2">Category</div>
          <div className="col-span-2">Scope</div>
          <div className="col-span-2 text-right">Published</div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#0F172A] dark:text-slate-100">
              No matching entries found.
            </p>
            <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
              Try clearing your search query or switching to All categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="mt-4 inline-flex items-center rounded-lg border border-[#E5E2DC] px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8F7F4] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#E5E2DC] dark:divide-slate-800" data-testid="work-feed-list">
            {filteredItems.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelectItem(item)}
                  aria-label={`Read preview for ${item.title}`}
                  className="group grid w-full grid-cols-1 items-center gap-3 px-6 py-5 text-left transition-colors duration-150 hover:bg-[#F8F7F4]/80 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--accent-primary)] md:grid-cols-12 md:gap-4 dark:hover:bg-slate-800/40"
                >
                  <div className="md:col-span-6">
                    <div className="flex items-start gap-2">
                      <span className="text-base font-semibold text-[#0F172A] transition-colors group-hover:text-[var(--accent-primary)] dark:text-[#F8FAFC]">
                        {item.title}
                      </span>
                      <ArrowUpRight
                        className="mt-1 h-4 w-4 shrink-0 text-[#94A3B8] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent-primary)]"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-sm text-[#475569] dark:text-slate-300">
                      {item.summary}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-[#64748B] md:col-span-2 md:block dark:text-slate-400">
                    <span className="font-medium text-[#0F172A] dark:text-slate-200">
                      {item.category}
                    </span>
                    <span className="md:hidden" aria-hidden="true">
                      ·
                    </span>
                    <span className="block text-[11px] text-[#64748B] dark:text-slate-400">
                      {item.domainTag}
                    </span>
                  </div>

                  <div className="font-mono text-xs text-[#475569] md:col-span-2 dark:text-slate-300">
                    <span className="text-[var(--accent-secondary)]">
                      {item.metricLabel}
                    </span>
                    <span className="mx-1.5 md:hidden" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[11px] text-[#64748B] md:block dark:text-slate-400">
                      {item.readTime}
                    </span>
                  </div>

                  <div className="font-mono text-xs text-[#64748B] tabular-nums md:col-span-2 md:text-right dark:text-slate-400">
                    {item.date}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
