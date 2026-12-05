import { ChevronDown, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { FaqItem } from '../types';

interface DetailsFaqSectionProps {
  faqs: FaqItem[];
  onOpenAiAdvisor?: (starterQuestion?: string) => void;
}

export function DetailsFaqSection({
  faqs,
  onOpenAiAdvisor,
}: DetailsFaqSectionProps) {
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id ?? null);

  if (faqs.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="faq-details-heading"
      className="border-t border-[#E5E2DC] py-16 dark:border-slate-800"
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-primary)]">
            PROGRAM DETAILS &amp; FAQ
          </p>
          <h2
            id="faq-details-heading"
            className="mt-2 font-editorial text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl dark:text-[#F8FAFC]"
          >
            How Our Research, Consultancy &amp; 1-on-1 Sessions Work
          </h2>
          <p className="mt-3 text-sm leading-[1.65] text-[#475569] dark:text-slate-300">
            Clear standards on scholarship equity, WhatsApp &amp; video coaching, and open-science collaboration.
          </p>

          {onOpenAiAdvisor && (
            <button
              type="button"
              onClick={() =>
                onOpenAiAdvisor(
                  'How do I book a 1-on-1 WhatsApp session or apply for a fee waiver?',
                )
              }
              className="mt-5 inline-flex items-center gap-2 rounded-lg border border-[#E5E2DC] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F8F7F4] dark:border-slate-700 dark:bg-[#111C2D] dark:text-slate-100"
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>Ask Nova AI a Specific Question</span>
            </button>
          )}
        </div>

        <div className="space-y-3 lg:col-span-8">
          {faqs.map((faq) => {
            const isOpen = openId === faq.id;
            return (
              <div
                key={faq.id}
                className="rounded-xl border border-[#E5E2DC] bg-white dark:border-slate-800 dark:bg-[#111C2D]"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : faq.id)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <div>
                    <span className="block font-mono text-[11px] font-medium text-[var(--accent-primary)]">
                      {faq.category}
                    </span>
                    <span className="mt-0.5 block font-editorial text-lg font-semibold text-[#0F172A] dark:text-white">
                      {faq.question}
                    </span>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-[#E5E2DC] px-5 py-4 text-sm leading-[1.65] text-[#475569] dark:border-slate-800 dark:text-slate-300">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
