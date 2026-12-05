import {
  Compass,
  Globe,
  Layers,
  Microscope,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { CoreValueItem, SiteConfig } from '../types';
import { addCoreValueCard, deleteCoreValueCard } from '../utils/editorConfig';
import { EditableText } from './EditablePrimitives';

interface CoreValuesSectionProps {
  header: SiteConfig['coreValuesHeader'];
  values: CoreValueItem[];
  editMode: boolean;
  onUpdateHeader: (patch: Partial<SiteConfig['coreValuesHeader']>) => void;
  onUpdateValues: (nextValues: CoreValueItem[]) => void;
}

function renderValueIcon(iconKey: CoreValueItem['iconKey']) {
  const iconProps = {
    className: 'h-4 w-4 text-[var(--accent-primary)]',
    strokeWidth: 1.75,
    'aria-hidden': true as const,
  };

  switch (iconKey) {
    case 'microscope':
      return <Microscope {...iconProps} />;
    case 'globe':
      return <Globe {...iconProps} />;
    case 'compass':
      return <Compass {...iconProps} />;
    case 'layers':
      return <Layers {...iconProps} />;
    case 'shield':
      return <ShieldCheck {...iconProps} />;
  }
}

export function CoreValuesSection({
  header,
  values,
  editMode,
  onUpdateHeader,
  onUpdateValues,
}: CoreValuesSectionProps) {
  const handleUpdateItem = (
    id: string,
    patch: Partial<CoreValueItem>,
  ) => {
    onUpdateValues(
      values.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  return (
    <section
      id="core-values"
      aria-labelledby="values-heading"
      className="border-t border-[#E5E2DC] py-16 dark:border-slate-800"
    >
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-medium tracking-wider text-[#475569] dark:text-slate-400">
            <EditableText
              value={header.kicker}
              onChange={(val) => onUpdateHeader({ kicker: val })}
              editMode={editMode}
              ariaLabel="Core values kicker"
            />
          </p>
          <h2
            id="values-heading"
            className="mt-2 font-editorial text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl dark:text-[#F8FAFC]"
          >
            <EditableText
              value={header.title}
              onChange={(val) => onUpdateHeader({ title: val })}
              editMode={editMode}
              ariaLabel="Core values title"
            />
          </h2>
        </div>

        <div className="flex flex-col items-start gap-3 sm:items-end">
          <p className="max-w-md text-sm leading-relaxed text-[#475569] dark:text-slate-400">
            <EditableText
              value={header.subtitle}
              onChange={(val) => onUpdateHeader({ subtitle: val })}
              editMode={editMode}
              multiline
              ariaLabel="Core values subtitle"
            />
          </p>

          {editMode && (
            <button
              type="button"
              onClick={() => onUpdateValues(addCoreValueCard(values))}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Core Value</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {values.map((val) => (
          <article
            key={val.id}
            className="mesh-value-card relative flex flex-col justify-between rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.05)] transition-colors duration-150 hover:border-[#D6D1C8] dark:border-slate-800 dark:bg-[#111C2D] dark:hover:border-slate-700"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[var(--accent-secondary)] tabular-nums">
                  {val.number}
                </span>
                <div className="flex items-center gap-2">
                  {renderValueIcon(val.iconKey)}
                  {editMode && values.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateValues(deleteCoreValueCard(values, val.id))
                      }
                      aria-label={`Delete value ${val.title}`}
                      className="rounded p-1 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              <h3 className="mt-4 text-base font-semibold leading-snug text-[#0F172A] dark:text-[#F8FAFC]">
                <EditableText
                  value={val.title}
                  onChange={(nextTitle) =>
                    handleUpdateItem(val.id, { title: nextTitle })
                  }
                  editMode={editMode}
                  ariaLabel={`Title for value ${val.number}`}
                />
              </h3>
            </div>

            <p className="mt-3 text-[13px] leading-[1.6] text-[#475569] dark:text-slate-300">
              <EditableText
                value={val.description}
                onChange={(nextDesc) =>
                  handleUpdateItem(val.id, { description: nextDesc })
                }
                editMode={editMode}
                multiline
                ariaLabel={`Description for value ${val.number}`}
              />
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
