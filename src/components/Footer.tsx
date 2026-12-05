import { Bug, Mail } from 'lucide-react';
import type { PageId } from '../types';
import { ThemeToggle } from './ThemeToggle';

interface FooterProps {
  brandName: string;
  founderName: string;
  contactEmail: string;
  onNavigate: (page: PageId) => void;
  onOpenBugReport: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const FOOTER_LINKS: { id: PageId; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'research', label: 'Research' },
  { id: 'consultancy', label: 'Consultancy' },
  { id: 'courses', label: 'Courses & Prep' },
  { id: 'offers', label: '1-on-1 Offers' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'contact', label: 'Contact' },
];

export function Footer({
  brandName,
  founderName,
  contactEmail,
  onNavigate,
  onOpenBugReport,
  isDark,
  onToggleTheme,
}: FooterProps) {
  return (
    <footer className="border-t border-slate-800 bg-[#0F172A] text-slate-100">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="font-editorial text-lg font-semibold tracking-tight text-white">
              {brandName} Enterprises
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Academic Research Platform, Courses &amp; Student Consultancy · Founded by {founderName}
            </p>
            <a
              href={`mailto:${contactEmail}`}
              className="mt-2 inline-flex items-center gap-1.5 font-mono text-xs text-teal-300 transition-colors hover:text-white"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{contactEmail}</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5">
              {FOOTER_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={link.id === 'home' ? '/' : `/${link.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(link.id);
                  }}
                  className="text-xs font-medium text-slate-300 transition-colors hover:text-white whitespace-nowrap"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {brandName} Enterprises. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <p className="font-mono text-[11px] text-amber-400/90">
              Open Inquiry · Equitable Mentorship · Field Execution
            </p>
            <button
              type="button"
              onClick={onOpenBugReport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1 font-mono text-[11px] font-medium text-slate-200 transition-colors hover:border-amber-400/60 hover:text-white"
            >
              <Bug className="h-3 w-3 text-amber-400" aria-hidden="true" />
              <span>Report a Bug</span>
            </button>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('admin');
              }}
              className="font-mono text-[11px] text-slate-400 underline-offset-4 hover:text-white hover:underline"
            >
              Founder Admin
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
