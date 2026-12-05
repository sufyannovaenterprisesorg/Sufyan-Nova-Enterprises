import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Globe,
  Inbox,
  Palette,
  Pencil,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { SectionKey, ThemePreset } from '../types';
import { ThemeToggle } from './ThemeToggle';

interface StudioUtilityBarProps {
  kickerText: string;
  isDark: boolean;
  onToggleTheme: () => void;
  presets: ThemePreset[];
  activePresetId: string;
  onSelectPreset: (id: string) => void;
  isAdmin: boolean;
  editMode: boolean;
  onToggleEditMode: () => void;
  onOpenInbox: () => void;
  onOpenAdminConsole?: () => void;
  onPublishLive?: () => void;
  publishingLive?: boolean;
  sectionOrder: SectionKey[];
  hiddenSections: SectionKey[];
  onReorderSection: (key: SectionKey, direction: 'up' | 'down') => void;
  onToggleSectionVisibility: (key: SectionKey) => void;
  onExportJson: () => void;
  onCopyJson: () => void;
  onResetConfig: () => void;
  showSectionControls?: boolean;
}

const SECTION_LABELS: Record<SectionKey, string> = {
  hero: 'Hero Showcase',
  pillars: 'Three Pillars',
  values: 'Core Values',
  gallery: 'Visual Gallery',
  publications: 'Publications Feed',
  contact: 'Consultancy Form',
};

export function StudioUtilityBar({
  kickerText,
  isDark,
  onToggleTheme,
  presets,
  activePresetId,
  onSelectPreset,
  isAdmin,
  editMode,
  onToggleEditMode,
  onOpenInbox,
  onOpenAdminConsole,
  onPublishLive,
  publishingLive = false,
  sectionOrder,
  hiddenSections,
  onReorderSection,
  onToggleSectionVisibility,
  onExportJson,
  onCopyJson,
  onResetConfig,
  showSectionControls = true,
}: StudioUtilityBarProps) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  const handleCopy = () => {
    onCopyJson();
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  return (
    <div className="mb-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E2DC] pb-4 dark:border-slate-800">
        <p className="font-mono text-xs font-medium tracking-[0.16em] text-[var(--accent-primary)]">
          {kickerText}
        </p>

        <div className="relative flex flex-wrap items-center gap-2">
          <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />

          {/* Color Theme Customizer Trigger */}
          <button
            type="button"
            onClick={() => setPaletteOpen((prev) => !prev)}
            aria-expanded={paletteOpen}
            aria-label="Customize accent color theme"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F8F7F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] dark:border-slate-800 dark:bg-[#111C2D] dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Palette
              className="h-3.5 w-3.5 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <span>Theme Colors</span>
          </button>

          {/* Admin-Only Controls: Never shown to public visitors or customers */}
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={onToggleEditMode}
                aria-pressed={editMode}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] whitespace-nowrap shrink-0 ${
                  editMode
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                    : 'border-[#E5E2DC] bg-white text-[#0F172A] hover:bg-[#F8F7F4] dark:border-slate-800 dark:bg-[#111C2D] dark:text-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{editMode ? 'Editing Live' : 'Edit Page'}</span>
              </button>

              {onPublishLive && (
                <button
                  type="button"
                  onClick={onPublishLive}
                  disabled={publishingLive}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{publishingLive ? 'Publishing...' : 'Publish Live'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenInbox}
                aria-label="Open founder inquiry inbox"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F8F7F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] dark:border-slate-800 dark:bg-[#111C2D] dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Inbox
                  className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <span>Founder Inbox</span>
              </button>

              {onOpenAdminConsole && (
                <button
                  type="button"
                  onClick={onOpenAdminConsole}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F8F7F4] dark:border-slate-800 dark:bg-[#111C2D] dark:text-slate-100 whitespace-nowrap shrink-0"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-secondary)]" aria-hidden="true" />
                  <span>Admin Console</span>
                </button>
              )}
            </>
          )}

          {/* Color Theme Customizer Popover */}
          {paletteOpen && (
            <div
              role="dialog"
              aria-label="Color theme customizer"
              className="absolute top-11 right-0 z-30 w-72 rounded-xl border border-[#E5E2DC] bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-[#111C2D]"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-slate-300">
                  Accent Palette
                </span>
                <button
                  type="button"
                  onClick={() => setPaletteOpen(false)}
                  aria-label="Close color customizer"
                  className="rounded p-1 text-[#64748B] hover:bg-gray-100 dark:hover:bg-slate-800"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-2">
                {presets.map((preset) => {
                  const isActive = preset.id === activePresetId;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset.id)}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                        isActive
                          ? 'border-[var(--accent-primary)] bg-[#F8F7F4] text-[#0F172A] dark:bg-slate-800/80 dark:text-white'
                          : 'border-[#E5E2DC] bg-white text-[#475569] hover:bg-[#F8F7F4] dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="flex items-center -space-x-1">
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-white/70"
                            style={{ backgroundColor: preset.primary }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-white/70"
                            style={{ backgroundColor: preset.secondary }}
                          />
                        </span>
                        <span>{preset.name}</span>
                      </span>
                      {isActive && (
                        <Check
                          className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Live Visual Editor Control Strip (Admin Only) */}
      {isAdmin && editMode && (
        <div
          data-testid="edit-mode-toolbar"
          className="mt-4 rounded-xl border border-[var(--accent-primary)]/40 bg-white p-4 shadow-sm dark:bg-[#111C2D]"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="font-mono text-xs font-semibold text-[var(--accent-primary)]">
                VISUAL EDIT MODE ACTIVE
              </div>
              <p className="mt-0.5 text-xs text-[#475569] dark:text-slate-300">
                Click any outlined text to edit live, swap images directly on cards, add or delete entries, or export updated config JSON.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onExportJson}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export content.json</span>
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0"
              >
                {copiedJson ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    <span>Copied JSON</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy JSON</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onResetConfig}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] px-3 py-1.5 text-xs font-medium text-[#475569] hover:bg-gray-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Defaults</span>
              </button>
            </div>
          </div>

          {showSectionControls && (
            <div className="mt-4 border-t border-[#E5E2DC] pt-3 dark:border-slate-800">
              <div className="mb-2 font-mono text-[11px] uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                Section Order &amp; Visibility
              </div>
              <div className="flex flex-wrap gap-2">
                {sectionOrder.map((key, idx) => {
                  const isHidden = hiddenSections.includes(key);
                  return (
                    <div
                      key={key}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                        isHidden
                          ? 'border-dashed border-gray-300 bg-gray-50 text-[#64748B] dark:border-slate-700 dark:bg-slate-900'
                          : 'border-[#E5E2DC] bg-[#F8F7F4] text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <span className="font-medium">{SECTION_LABELS[key]}</span>
                      <button
                        type="button"
                        onClick={() => onReorderSection(key, 'up')}
                        disabled={idx === 0}
                        aria-label={`Move ${SECTION_LABELS[key]} up`}
                        className="rounded p-0.5 hover:bg-black/5 disabled:opacity-30 dark:hover:bg-white/10"
                      >
                        <ArrowUp className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onReorderSection(key, 'down')}
                        disabled={idx === sectionOrder.length - 1}
                        aria-label={`Move ${SECTION_LABELS[key]} down`}
                        className="rounded p-0.5 hover:bg-black/5 disabled:opacity-30 dark:hover:bg-white/10"
                      >
                        <ArrowDown className="h-3 w-3" aria-hidden="true" />
                      </button>
                      {key !== 'hero' && (
                        <button
                          type="button"
                          onClick={() => onToggleSectionVisibility(key)}
                          aria-label={
                            isHidden
                              ? `Show ${SECTION_LABELS[key]}`
                              : `Hide ${SECTION_LABELS[key]}`
                          }
                          className="rounded p-0.5 hover:bg-black/5 dark:hover:bg-white/10"
                        >
                          {isHidden ? (
                            <EyeOff className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <Eye className="h-3 w-3" aria-hidden="true" />
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
