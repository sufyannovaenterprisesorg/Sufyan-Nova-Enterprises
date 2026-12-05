import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect } from 'react';
import type { GalleryItem } from '../types';

interface GalleryLightboxModalProps {
  items: GalleryItem[];
  activeIndex: number | null;
  onClose: () => void;
  onNavigateIndex: (nextIndex: number) => void;
}

export function GalleryLightboxModal({
  items,
  activeIndex,
  onClose,
  onNavigateIndex,
}: GalleryLightboxModalProps) {
  const item = activeIndex !== null ? items[activeIndex] ?? null : null;

  useEffect(() => {
    if (activeIndex === null) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowRight') {
        onNavigateIndex((activeIndex + 1) % items.length);
      } else if (event.key === 'ArrowLeft') {
        onNavigateIndex((activeIndex - 1 + items.length) % items.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, items.length, onClose, onNavigateIndex]);

  if (!item || activeIndex === null) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/80 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lightbox-title"
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E5E2DC] bg-white shadow-2xl dark:border-slate-700 dark:bg-[#111C2D]"
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F8F7F4] dark:bg-slate-900">
          <img
            src={item.imageUrl}
            alt={item.title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close lightbox"
            className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 bg-[#0F172A]/75 text-white backdrop-blur-sm transition-colors hover:bg-[#0F172A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-[#64748B] dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[var(--accent-primary)]">
                {item.category}
              </span>
              <span aria-hidden="true">·</span>
              <span>{item.date}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[var(--accent-secondary)]">{item.metric}</span>
            </div>

            <span className="tabular-nums">
              {activeIndex + 1} / {items.length}
            </span>
          </div>

          <h3
            id="lightbox-title"
            className="mt-3 font-editorial text-2xl font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {item.title}
          </h3>

          <p className="mt-2 text-sm font-medium text-[#334155] dark:text-slate-200">
            {item.caption}
          </p>

          <p className="mt-3 text-sm leading-[1.65] text-[#475569] dark:text-slate-300">
            {item.details}
          </p>

          <div className="mt-6 flex items-center justify-between border-t border-[#E5E2DC] pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() =>
                onNavigateIndex((activeIndex - 1 + items.length) % items.length)
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8F7F4] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateIndex((activeIndex + 1) % items.length)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8F7F4] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
