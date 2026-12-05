import {
  ArrowRight,
  MessageSquare,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { AiChatMessage, OfferItem, PageId, SiteConfig } from '../types';

interface AiAdvisorWidgetProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  starterPrompt: string | null;
  onConsumeStarterPrompt: () => void;
  siteConfig: SiteConfig;
  offers: OfferItem[];
  onNavigate: (page: PageId) => void;
}

const QUICK_PROMPTS = [
  'Why choose Sufyan Nova Enterprises?',
  'Which offer fits US college applications?',
  'How do 1-on-1 WhatsApp sessions work?',
  'Tell me about Sufyan Khan’s research & impact',
];

function buildSiteContextSummary(
  siteConfig: SiteConfig,
  offers: OfferItem[],
): string {
  const activeOffers = offers
    .filter((o) => o.active)
    .slice(0, 8)
    .map(
      (o) =>
        `- ${o.title} (${o.deliveryMode}, ${o.priceUsd === 0 ? 'Free / Fee Waiver' : `$${o.priceUsd} ${o.billingLabel}`}, ${o.duration}): ${o.summary}`,
    )
    .join('\n');

  const researchTitles = siteConfig.researchSection.cards
    .slice(0, 6)
    .map((c) => `- ${c.title} [${c.status}]`)
    .join('\n');

  return [
    `Brand: ${siteConfig.brandName} Enterprises`,
    `Founder: ${siteConfig.founderName} (${siteConfig.portfolioSection.founderLocation})`,
    `Contact Email: ${siteConfig.contact.email}`,
    `Active Offers:\n${activeOffers}`,
    `Research Tracks:\n${researchTitles}`,
  ].join('\n\n');
}

export function AiAdvisorWidget({
  isOpen,
  onOpenChange,
  starterPrompt,
  onConsumeStarterPrompt,
  siteConfig,
  offers,
  onNavigate,
}: AiAdvisorWidgetProps) {
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Welcome to Sufyan Nova Enterprises. Ask me about Sufyan Khan's life-science research, university admissions mentorship, scholarship fee waivers, or how to book a 1-on-1 WhatsApp or video call.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const sendQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || loading) {
      return;
    }

    const userMsg: AiChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setErrorMsg(null);
    setLoading(true);

    try {
      const response = await fetch('/api/ai/qna', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          history: messages.slice(-6).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          siteSummary: buildSiteContextSummary(siteConfig, offers),
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        answer?: string;
        error?: string;
      };

      if (!response.ok || !data.answer) {
        setErrorMsg(
          data.error ||
            'Unable to reach Nova AI right now. You can explore Offers or use the Contact form directly.',
        );
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: data.answer as string,
        },
      ]);
    } catch {
      setErrorMsg(
        'Network error while reaching Nova AI. Please check your connection or use the Customer Portal.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && starterPrompt) {
      const q = starterPrompt;
      onConsumeStarterPrompt();
      void sendQuestion(q);
    }
  }, [isOpen, starterPrompt]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, errorMsg]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  return (
    <>
      {/* Compact Floating Trigger */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="Open Sufyan Nova AI Q&A Advisor"
          className="fixed right-5 bottom-5 z-40 inline-flex items-center gap-2 rounded-xl border border-[#E5E2DC] bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition-transform duration-150 hover:-translate-y-0.5 dark:border-slate-700 dark:bg-[var(--accent-primary)]"
        >
          <Sparkles className="h-3.5 w-3.5 text-teal-300 dark:text-white" aria-hidden="true" />
          <span>Ask Nova AI</span>
        </button>
      )}

      {/* Clean Advisory Drawer */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="Sufyan Nova AI Q&A Advisor"
          className="fixed right-4 bottom-4 z-50 flex h-[min(560px,82vh)] w-[min(410px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-2xl dark:border-slate-700 dark:bg-[#111C2D]"
        >
          <div className="flex items-center justify-between border-b border-[#E5E2DC] bg-[#0F172A] px-4 py-3 text-white dark:border-slate-800">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-teal-300" aria-hidden="true" />
              <div>
                <h2 className="font-editorial text-base font-semibold leading-tight">
                  Sufyan Nova AI Advisor
                </h2>
                <p className="font-mono text-[10px] text-slate-300">
                  Research · Admissions · Offers · 1-on-1 Guidance
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close AI Advisor"
              className="rounded-lg p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto bg-[#F8F7F4] p-4 dark:bg-[#0B111E]"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'border border-[#E5E2DC] bg-white text-[#0F172A] dark:border-slate-800 dark:bg-[#111C2D] dark:text-slate-100'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-xl border border-[#E5E2DC] bg-white px-3.5 py-2 text-xs text-[#64748B] dark:border-slate-800 dark:bg-[#111C2D] dark:text-slate-400">
                  Thinking...
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
              >
                {errorMsg}
              </div>
            )}

            {messages.length <= 2 && !loading && (
              <div className="pt-1">
                <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                  Popular Questions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendQuestion(q)}
                      className="rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1.5 text-left text-[11px] font-medium text-[#0F172A] transition-colors hover:border-[var(--accent-primary)] dark:border-slate-800 dark:bg-[#111C2D] dark:text-slate-200"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quick Promotion Actions */}
          <div className="flex items-center justify-between gap-2 border-t border-[#E5E2DC] bg-white px-3 py-2 text-[11px] dark:border-slate-800 dark:bg-[#111C2D]">
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onNavigate('offers');
              }}
              className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline"
            >
              <span>Browse Offers</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onNavigate('portal');
              }}
              className="inline-flex items-center gap-1 font-semibold text-[#0F172A] hover:underline dark:text-slate-200"
            >
              <span>Book 1-on-1 Call in Portal</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#E5E2DC] bg-white p-3 dark:border-slate-800 dark:bg-[#111C2D]"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about admissions, research, or offers..."
              aria-label="Ask Sufyan Nova AI a question"
              className="flex-1 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[var(--accent-primary)] focus:outline-none dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
            />
            <button
              type="submit"
              disabled={loading || input.trim().length < 2}
              aria-label="Send question"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white transition-colors hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
