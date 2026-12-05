import {
  Menu,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { PageId } from '../types';
import { ThemeToggle } from './ThemeToggle';

interface NavbarProps {
  brandName: string;
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  cartCount: number;
  onOpenCart: () => void;
  isSignedIn: boolean;
  isAdmin: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
}

const DESKTOP_NAV_ITEMS: { id: PageId; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'research', label: 'Research' },
  { id: 'consultancy', label: 'Consultancy' },
  { id: 'courses', label: 'Courses' },
  { id: 'portfolio', label: 'Portfolio' },
];

const MOBILE_EXTRA_ITEMS: { id: PageId; label: string }[] = [
  ...DESKTOP_NAV_ITEMS,
  { id: 'offers', label: '1-on-1 Offers' },
  { id: 'values', label: 'Core Values' },
  { id: 'contact', label: 'Contact' },
];

export function Navbar({
  brandName,
  currentPage,
  onNavigate,
  cartCount,
  onOpenCart,
  isSignedIn,
  isAdmin,
  isDark,
  onToggleTheme,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (page: PageId) => {
    setMobileMenuOpen(false);
    onNavigate(page);
  };

  const primaryCtaTarget: PageId = isAdmin ? 'admin' : 'dashboard';
  const primaryCtaLabel = isAdmin
    ? 'Admin Console'
    : isSignedIn
      ? 'My Dashboard'
      : 'Start Learning';

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E2DC]/90 bg-[#F8F7F4]/88 backdrop-blur-md transition-colors duration-150 dark:border-slate-800/90 dark:bg-[#0B111E]/88">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('home');
          }}
          className="font-editorial text-lg font-semibold tracking-tight text-[#0F172A] transition-colors hover:text-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-primary)] dark:text-[#F8FAFC] whitespace-nowrap shrink-0"
        >
          {brandName}
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
          {DESKTOP_NAV_ITEMS.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <a
                key={item.id}
                href={item.id === 'home' ? '/' : `/${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-primary)] whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[#0F172A] dark:text-[#F8FAFC]'
                    : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-[#F8FAFC]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[2px] bg-[var(--accent-primary)]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Compact Cart + Primary CTA + Mobile Trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping cart (${cartCount} items)`}
            className="cta-tactile inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F8F7F4] dark:border-slate-800 dark:bg-[#111C2D] dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <ShoppingBag
              className="h-3.5 w-3.5 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <span className="font-mono tabular-nums">{cartCount}</span>
          </button>

          <button
            type="button"
            onClick={() => handleLinkClick(primaryCtaTarget)}
            className="cta-tactile hidden sm:inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[var(--accent-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] whitespace-nowrap shrink-0"
          >
            {isAdmin ? (
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{primaryCtaLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E2DC] bg-white text-[#0F172A] transition-colors hover:bg-[#F8F7F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] lg:hidden dark:border-slate-800 dark:bg-[#111C2D] dark:text-slate-100 dark:hover:bg-slate-800"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-[#E5E2DC] bg-[#F8F7F4] px-4 py-4 lg:hidden dark:border-slate-800 dark:bg-[#0B111E]"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {MOBILE_EXTRA_ITEMS.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <a
                  key={item.id}
                  href={item.id === 'home' ? '/' : `/${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[var(--accent-primary)]/12 text-[var(--accent-primary)]'
                      : 'text-[#475569] hover:bg-white hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-[#111C2D] dark:hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="font-mono text-[11px] uppercase tracking-wider">
                      Active
                    </span>
                  )}
                </a>
              );
            })}
          </nav>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E2DC] pt-4 dark:border-slate-800">
            <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
            <div className="flex items-center gap-2">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleLinkClick('dashboard')}
                  className="inline-flex items-center justify-center rounded-lg border border-[#E5E2DC] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] dark:border-slate-700 dark:bg-[#111C2D] dark:text-slate-100 whitespace-nowrap shrink-0"
                >
                  Student Dashboard
                </button>
              )}
              <button
                type="button"
                onClick={() => handleLinkClick(primaryCtaTarget)}
                className="inline-flex items-center justify-center rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0"
              >
                {primaryCtaLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
