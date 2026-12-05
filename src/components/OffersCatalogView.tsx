import {
  ArrowRight,
  Check,
  MessageCircle,
  PhoneCall,
  Search,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { OfferFilterCategory, OfferItem } from '../types';
import { filterOffers } from '../utils/catalog';

interface OffersCatalogViewProps {
  offers: OfferItem[];
  onSelectOfferToBuy: (offer: OfferItem) => void;
  onRequestCustomOrCall: (defaultType?: '1-on-1 WhatsApp Session' | '1-on-1 Video/Voice Call' | 'Custom Offer Package') => void;
  onAskAiAboutOffer?: (offerTitle: string) => void;
  showSearch?: boolean;
  compactHeader?: boolean;
}

const OFFER_CATEGORIES: OfferFilterCategory[] = [
  'All',
  '1-on-1 Coaching',
  'Admissions',
  'Research',
  'Resources',
];

export function OffersCatalogView({
  offers,
  onSelectOfferToBuy,
  onRequestCustomOrCall,
  onAskAiAboutOffer,
  showSearch = true,
  compactHeader = false,
}: OffersCatalogViewProps) {
  const [category, setCategory] = useState<OfferFilterCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const visibleOffers = useMemo(
    () => filterOffers(offers, category, searchQuery, false),
    [offers, category, searchQuery],
  );

  return (
    <div className="space-y-8">
      {!compactHeader && (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-xs font-medium tracking-wider text-[var(--accent-primary)]">
              MENTORSHIP, RESEARCH &amp; 1-ON-1 CONSULTATIONS
            </p>
            <h2 className="mt-2 font-editorial text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl dark:text-[#F8FAFC]">
              Offers, Packages &amp; Direct 1-on-1 Sessions
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-[1.65] text-[#475569] dark:text-slate-300">
              Select a structured admissions sprint, research mentorship cohort, or direct 1-on-1 WhatsApp or video call with Sufyan Khan. Rural and under-resourced scholars can request a fee waiver on every core track.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onRequestCustomOrCall('1-on-1 WhatsApp Session')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F8F7F4] dark:border-slate-700 dark:bg-[#111C2D] dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <MessageCircle className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>Book 1-on-1 WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={() => onRequestCustomOrCall('Custom Offer Package')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0"
            >
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Request Custom Offer</span>
            </button>
          </div>
        </div>
      )}

      {/* Filter Tabs + Optional Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Filter offers by category"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E5E2DC] bg-white p-1 dark:border-slate-800 dark:bg-[#111C2D]"
        >
          {OFFER_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {showSearch && (
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search offers"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search offers, WhatsApp, essays..."
              className="w-full rounded-lg border border-[#E5E2DC] bg-white py-2 pr-3 pl-8 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[var(--accent-primary)] focus:outline-none dark:border-slate-800 dark:bg-[#111C2D] dark:text-slate-100"
            />
          </div>
        )}
      </div>

      {/* Offers Grid */}
      {visibleOffers.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-10 text-center dark:border-slate-800 dark:bg-[#111C2D]">
          <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
            No matching offers found.
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
            Clear your filter or request a tailored package directly.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setCategory('All');
                setSearchQuery('');
              }}
              className="rounded-lg border border-[#E5E2DC] px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8F7F4] dark:border-slate-700 dark:text-slate-100"
            >
              Show All Offers
            </button>
            <button
              type="button"
              onClick={() => onRequestCustomOrCall('Custom Offer Package')}
              className="rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
            >
              Request Custom Offer
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleOffers.map((offer) => (
            <article
              key={offer.id}
              data-testid={`offer-card-${offer.id}`}
              className="flex flex-col justify-between rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.05)] transition-colors duration-150 hover:border-[#D6D1C8] dark:border-slate-800 dark:bg-[#111C2D] dark:hover:border-slate-700"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="font-semibold text-[var(--accent-primary)]">
                    {offer.category} · {offer.deliveryMode}
                  </span>
                  {offer.badge && (
                    <span className="font-medium text-[var(--accent-secondary)]">
                      {offer.badge}
                    </span>
                  )}
                </div>

                <h3 className="mt-3 font-editorial text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                  {offer.title}
                </h3>

                <div className="mt-3 flex items-baseline gap-2 border-y border-[#E5E2DC] py-3 dark:border-slate-800">
                  <span className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums dark:text-white">
                    {offer.priceUsd === 0 ? 'Free' : `$${offer.priceUsd}`}
                  </span>
                  <span className="font-mono text-xs text-[#64748B] dark:text-slate-400">
                    {offer.billingLabel} · {offer.duration}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-[1.6] text-[#475569] dark:text-slate-300">
                  {offer.summary}
                </p>

                <ul className="mt-4 space-y-2 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
                  {offer.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 space-y-2.5 border-t border-[#E5E2DC] pt-4 dark:border-slate-800">
                {offer.feeWaiverAvailable && offer.priceUsd > 0 && (
                  <p className="font-mono text-[11px] text-[var(--accent-secondary)]">
                    Scholarship fee waiver selectable at checkout
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => onSelectOfferToBuy(offer)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)]"
                >
                  <span>
                    {offer.priceUsd === 0 ? 'Apply for Free Slot' : 'Select & Buy Offer'}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                {onAskAiAboutOffer && (
                  <button
                    type="button"
                    onClick={() => onAskAiAboutOffer(offer.title)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs font-medium text-[#475569] transition-colors hover:text-[#0F172A] dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:text-white"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                    <span>Ask AI Advisor About This Offer</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
