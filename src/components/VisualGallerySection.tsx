import { Maximize2, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { GalleryItem, SiteConfig } from '../types';
import { filterGalleryItems } from '../utils/catalog';
import { addGalleryCard, deleteGalleryCard } from '../utils/editorConfig';
import { EditableImage, EditableText } from './EditablePrimitives';
import { GalleryLightboxModal } from './GalleryLightboxModal';

interface VisualGallerySectionProps {
  header: SiteConfig['galleryHeader'];
  items: GalleryItem[];
  editMode: boolean;
  onUpdateHeader: (patch: Partial<SiteConfig['galleryHeader']>) => void;
  onUpdateItems: (nextItems: GalleryItem[]) => void;
}

const GALLERY_FILTERS: ('All' | GalleryItem['category'])[] = [
  'All',
  'Research Blueprints',
  'Student Milestones',
  'Educational Resources',
];

export function VisualGallerySection({
  header,
  items,
  editMode,
  onUpdateHeader,
  onUpdateItems,
}: VisualGallerySectionProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<'All' | GalleryItem['category']>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filteredItems = useMemo(
    () => filterGalleryItems(items, selectedCategory),
    [items, selectedCategory],
  );

  const handleUpdateItem = (id: string, patch: Partial<GalleryItem>) => {
    onUpdateItems(
      items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  return (
    <section
      aria-labelledby="visual-gallery-heading"
      className="border-t border-[#E5E2DC] py-16 dark:border-slate-800"
    >
      <div className="mb-8 flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-xl">
          <p className="font-mono text-xs font-medium tracking-wider text-[#475569] dark:text-slate-400">
            <EditableText
              value={header.kicker}
              onChange={(val) => onUpdateHeader({ kicker: val })}
              editMode={editMode}
              ariaLabel="Visual gallery kicker"
            />
          </p>
          <h2
            id="visual-gallery-heading"
            className="mt-2 font-editorial text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl dark:text-[#F8FAFC]"
          >
            <EditableText
              value={header.title}
              onChange={(val) => onUpdateHeader({ title: val })}
              editMode={editMode}
              ariaLabel="Visual gallery title"
            />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-slate-400">
            <EditableText
              value={header.subtitle}
              onChange={(val) => onUpdateHeader({ subtitle: val })}
              editMode={editMode}
              multiline
              ariaLabel="Visual gallery subtitle"
            />
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div
            role="group"
            aria-label="Filter visual gallery"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E5E2DC] bg-white p-1 dark:border-slate-800 dark:bg-[#111C2D]"
          >
            {GALLERY_FILTERS.map((cat) => {
              const isActive = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {editMode && (
            <button
              type="button"
              onClick={() =>
                onUpdateItems(
                  addGalleryCard(
                    items,
                    items[0]?.imageUrl ?? '/src/assets/images/gallery_curriculum_lab_1796450444528.jpg',
                  ),
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Visual Card</span>
            </button>
          )}
        </div>
      </div>

      {/* Bento / Masonry Showcase Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3" data-testid="visual-gallery-grid">
        {filteredItems.map((item, idx) => (
          <article
            key={item.id}
            className={`group flex flex-col overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_2px_14px_-4px_rgba(15,23,42,0.06)] transition-all duration-150 hover:border-[#D6D1C8] dark:border-slate-800 dark:bg-[#111C2D] dark:hover:border-slate-700 ${
              idx === 0 && selectedCategory === 'All' ? 'lg:col-span-2' : ''
            }`}
          >
            <div
              className={`relative overflow-hidden ${
                idx === 0 && selectedCategory === 'All'
                  ? 'aspect-[16/9]'
                  : 'aspect-[4/3]'
              }`}
            >
              <EditableImage
                src={item.imageUrl}
                alt={item.title}
                onChange={(url) => handleUpdateItem(item.id, { imageUrl: url })}
                editMode={editMode}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />

              {!editMode && (
                <button
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  aria-label={`Open lightbox preview for ${item.title}`}
                  className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-[#0F172A]/75 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-[#0F172A]"
                >
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Inspect</span>
                </button>
              )}
            </div>

            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#64748B] dark:text-slate-400">
                    <span className="font-medium text-[var(--accent-primary)]">
                      {item.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.date}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--accent-secondary)]">
                      {item.metric}
                    </span>
                  </div>

                  {editMode && items.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateItems(deleteGalleryCard(items, item.id))
                      }
                      aria-label={`Delete gallery item ${item.title}`}
                      className="rounded p-1 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <h3 className="mt-3 font-editorial text-lg font-semibold leading-snug text-[#0F172A] dark:text-[#F8FAFC]">
                  <EditableText
                    value={item.title}
                    onChange={(val) => handleUpdateItem(item.id, { title: val })}
                    editMode={editMode}
                    ariaLabel={`Gallery title for ${item.title}`}
                  />
                </h3>

                <p className="mt-2 text-sm leading-[1.6] text-[#475569] dark:text-slate-300">
                  <EditableText
                    value={item.caption}
                    onChange={(val) =>
                      handleUpdateItem(item.id, { caption: val })
                    }
                    editMode={editMode}
                    multiline
                    ariaLabel={`Gallery caption for ${item.title}`}
                  />
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>

      <GalleryLightboxModal
        items={filteredItems}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigateIndex={setLightboxIndex}
      />
    </section>
  );
}
