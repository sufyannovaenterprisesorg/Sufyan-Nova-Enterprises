import { Check, Copy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { WorkItem } from '../types';

interface WorkReaderModalProps {
  item: WorkItem | null;
  onClose: () => void;
  onInquireAboutWork: (item: WorkItem) => void;
}

export function WorkReaderModal({
  item,
  onClose,
  onInquireAboutWork,
}: WorkReaderModalProps) {
  const [copiedCitation, setCopiedCitation] = useState(false);

  useEffect(() => {
    if (!item) {
      return;
    }

    setCopiedCitation(false);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, onClose]);

  if (!item) {
    return null;
  }

  const handleCopyCitation = async () => {
    try {
      await navigator.clipboard.writeText(item.citation);
      setCopiedCitation(true);
      setTimeout(() => setCopiedCitation(false), 2000);
    } catch {
      setCopiedCitation(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/65 p-4 backdrop-blur-xs"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-work-title"
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-2xl sm:p-8 dark:border-slate-700 dark:bg-[#111C2D]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E2DC] pb-5 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#64748B] dark:text-slate-400">
              <span className="font-semibold text-[var(--accent-primary)]">
                {item.category}
              </span>
              <span aria-hidden="true">·</span>
              <span>{item.domainTag}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{item.date}</span>
              <span aria-hidden="true">·</span>
              <span>{item.readTime}</span>
            </div>

            <h3
              id="modal-work-title"
              className="mt-3 font-editorial text-xl font-semibold leading-snug tracking-tight text-[#0F172A] sm:text-2xl dark:text-[#F8FAFC]"
            >
              {item.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E2DC] text-[#64748B] transition-colors hover:bg-[#F8F7F4] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          <div>
            <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
              Abstract &amp; Overview
            </h4>
            <p className="mt-2 text-sm leading-[1.65] text-[#334155] sm:text-[15px] dark:text-slate-300">
              {item.abstract}
            </p>
          </div>

          <div className="border-t border-[#E5E2DC] pt-5 dark:border-slate-800">
            <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
              Methodology &amp; Scope ({item.metricLabel})
            </h4>
            <p className="mt-2 text-sm leading-[1.65] text-[#334155] dark:text-slate-300">
              {item.methodology}
            </p>
          </div>

          <div className="border-t border-[#E5E2DC] pt-5 dark:border-slate-800">
            <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
              Key Takeaways
            </h4>
            <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#334155] dark:text-slate-300">
              {item.keyFindings.map((finding, index) => (
                <li key={finding} className="flex items-start gap-3">
                  <span className="font-mono text-xs font-semibold text-[var(--accent-primary)] tabular-nums">
                    0{index + 1}
                  </span>
                  <span>{finding}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-[#E5E2DC] pt-5 dark:border-slate-800">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                  Citation Reference
                </div>
                <p className="mt-1 font-mono text-xs text-[#0F172A] dark:text-slate-200">
                  {item.citation}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyCitation}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-1.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                {copiedCitation ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Citation</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E2DC] pt-5 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onInquireAboutWork(item)}
            className="inline-flex items-center justify-center rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0"
          >
            Request Discussion / Collaboration
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-lg border border-[#E5E2DC] px-4 py-2 text-xs font-medium text-[#475569] transition-colors hover:bg-[#F8F7F4] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
