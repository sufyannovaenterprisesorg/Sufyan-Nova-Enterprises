import { Check, ImagePlus, Upload, X } from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';

interface EditableTextProps {
  value: string;
  onChange: (nextValue: string) => void;
  editMode: boolean;
  multiline?: boolean;
  className?: string;
  as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'div';
  ariaLabel?: string;
}

export function EditableText({
  value,
  onChange,
  editMode,
  multiline = false,
  className = '',
  as: Tag = 'span',
  ariaLabel,
}: EditableTextProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  if (!editMode) {
    return <Tag className={className}>{value}</Tag>;
  }

  if (isEditing) {
    const commit = () => {
      const trimmed = draft.trim();
      if (trimmed) {
        onChange(trimmed);
      } else {
        setDraft(value);
      }
      setIsEditing(false);
    };

    if (multiline) {
      return (
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setDraft(value);
              setIsEditing(false);
            }
          }}
          rows={3}
          autoFocus
          aria-label={ariaLabel ?? 'Edit text'}
          className={`w-full rounded-lg border-2 border-[var(--accent-primary)] bg-white px-2.5 py-1.5 text-sm text-[#0F172A] focus:outline-none dark:bg-[#0F172A] dark:text-[#F8FAFC] ${className}`}
        />
      );
    }

    return (
      <input
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            commit();
          } else if (e.key === 'Escape') {
            setDraft(value);
            setIsEditing(false);
          }
        }}
        autoFocus
        aria-label={ariaLabel ?? 'Edit text'}
        className={`w-full rounded-lg border-2 border-[var(--accent-primary)] bg-white px-2 py-1 text-[#0F172A] focus:outline-none dark:bg-[#0F172A] dark:text-[#F8FAFC] ${className}`}
      />
    );
  }

  return (
    <Tag
      role="button"
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation();
        setIsEditing(true);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setIsEditing(true);
        }
      }}
      title="Click to edit text"
      className={`${className} ${multiline ? 'block' : 'inline-block'} cursor-text rounded outline-1 outline-dashed outline-[var(--accent-primary)]/60 outline-offset-4 transition-colors hover:bg-[var(--accent-primary)]/8`}
    >
      {value}
    </Tag>
  );
}

interface EditableImageProps {
  src: string;
  alt: string;
  onChange: (nextSrc: string) => void;
  editMode: boolean;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function EditableImage({
  src,
  alt,
  onChange,
  editMode,
  className = '',
  loading = 'lazy',
}: EditableImageProps) {
  const [hasError, setHasError] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState(src);

  useEffect(() => {
    setHasError(false);
    setUrlDraft(src);
  }, [src]);

  const handleFileUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
        setPopoverOpen(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      {hasError ? (
        <div className="flex h-full min-h-[160px] w-full flex-col items-center justify-center bg-gradient-to-br from-[#F8F7F4] to-[#E5E2DC] p-4 text-center dark:from-[#0F172A] dark:to-[#1E293B]">
          <span className="font-mono text-xs text-[#64748B] dark:text-slate-400">
            {alt}
          </span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading={loading}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className={className}
        />
      )}

      {editMode && (
        <div className="absolute top-3 right-3 z-20">
          {!popoverOpen ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPopoverOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-white/95 px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] shadow-sm backdrop-blur-sm transition-colors hover:bg-white dark:border-slate-700 dark:bg-[#0F172A]/95 dark:text-slate-100"
            >
              <ImagePlus className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>Swap Image</span>
            </button>
          ) : (
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-64 rounded-xl border border-[#E5E2DC] bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-[#0F172A]"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-slate-300">
                  Replace Image
                </span>
                <button
                  type="button"
                  onClick={() => setPopoverOpen(false)}
                  aria-label="Close image editor"
                  className="rounded p-1 text-[#64748B] hover:bg-gray-100 dark:hover:bg-slate-800"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <input
                type="url"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                placeholder="Paste image URL..."
                aria-label="Image URL"
                className="w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-2.5 py-1.5 text-xs text-[#0F172A] focus:border-[var(--accent-primary)] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />

              <div className="mt-2 flex items-center justify-between gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#E5E2DC] px-2.5 py-1 text-[11px] font-medium text-[#0F172A] hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                  <Upload className="h-3 w-3" aria-hidden="true" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    if (urlDraft.trim()) {
                      onChange(urlDraft.trim());
                    }
                    setPopoverOpen(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                >
                  <Check className="h-3 w-3" aria-hidden="true" />
                  <span>Apply</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
