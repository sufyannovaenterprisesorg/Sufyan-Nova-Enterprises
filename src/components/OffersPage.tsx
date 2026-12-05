import {
  ArrowRight,
  MessageCircle,
  PhoneCall,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { OfferItem, OfferRequestType, PageId } from '../types';
import { OffersCatalogView } from './OffersCatalogView';

interface OffersPageProps {
  offers: OfferItem[];
  onBuyOffer: (offer: OfferItem) => void;
  onRequestCall: (requestType?: OfferRequestType) => void;
  onOpenAiAdvisor: (starterQuestion?: string) => void;
  onNavigate: (page: PageId) => void;
}

export function OffersPage({
  offers,
  onBuyOffer,
  onRequestCall,
  onOpenAiAdvisor,
  onNavigate,
}: OffersPageProps) {
  return (
    <div className="space-y-14 pb-16">
      {/* Page Hero */}
      <section className="grid grid-cols-1 items-center gap-8 border-b border-[#E5E2DC] pb-12 lg:grid-cols-12 dark:border-slate-800">
        <div className="lg:col-span-8">
          <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-primary)]">
            CONSULTANCY OFFERS &amp; 1-ON-1 BOOKINGS
          </p>
          <h1 className="mt-3 font-editorial text-[clamp(2.2rem,4vw,3.4rem)] font-semibold leading-[1.08] tracking-tight text-[#0F172A] [text-wrap:balance] dark:text-[#F8FAFC]">
            Structured Mentorship Offers &amp; Direct 1-on-1 Sessions.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-[1.65] text-[#475569] dark:text-slate-300">
            Choose an admissions roadmap, research mentorship sprint, or open-science resource pack—or book a live 1-on-1 WhatsApp or Video consultation with Sufyan Khan inside your Customer Portal.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)]"
            >
              <span>Open Student Dashboard</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenAiAdvisor(
                  'Which Sufyan Nova offer gives me the strongest admissions and scholarship support?',
                )
              }
              className="inline-flex items-center gap-2 rounded-lg border border-[#E5E2DC] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8F7F4] dark:border-slate-700 dark:bg-[#111C2D] dark:text-slate-100"
            >
              <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>Ask Nova AI Advisor</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="space-y-4 rounded-2xl border border-[#E5E2DC] bg-white p-6 dark:border-slate-800 dark:bg-[#111C2D]">
            <div className="flex items-start gap-3">
              <MessageCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  1-on-1 WhatsApp Mentoring
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                  Low-bandwidth voice notes and structured WhatsApp chats for global scholars.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 border-t border-[#E5E2DC] pt-4 dark:border-slate-800">
              <PhoneCall
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  1-on-1 Strategy Video Calls
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                  Screen-shared Common App, Scoir, essay diagnostics, and interview practice.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 border-t border-[#E5E2DC] pt-4 dark:border-slate-800">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-secondary)]"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  Rural &amp; Underserved Equity
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                  Every admissions track includes selectable scholarship fee-waiver consideration.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog */}
      <OffersCatalogView
        offers={offers}
        onSelectOfferToBuy={onBuyOffer}
        onRequestCustomOrCall={onRequestCall}
        onAskAiAboutOffer={(title) =>
          onOpenAiAdvisor(
            `What outcomes and deliverables are included in "${title}"?`,
          )
        }
        compactHeader
      />
    </div>
  );
}
