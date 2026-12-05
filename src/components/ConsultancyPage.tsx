import { ArrowRight, Check } from 'lucide-react';
import type { ConsultancyProgram, ConsultancyTrack, SiteConfig } from '../types';
import { ConsultancyContactSection } from './ConsultancyContactSection';
import { EditableImage, EditableText } from './EditablePrimitives';

interface ConsultancyPageProps {
  consultancySection: SiteConfig['consultancySection'];
  programs: ConsultancyProgram[];
  contact: SiteConfig['contact'];
  whatsappNumber?: string;
  isAdmin?: boolean;
  heroImage: string;
  editMode: boolean;
  onUpdateConsultancySection: (next: SiteConfig['consultancySection']) => void;
  onUpdateHeroImage: (url: string) => void;
  onOpenOwnerInbox?: () => void;
  onOpenPortalRequest?: () => void;
  selectedTrack: ConsultancyTrack;
  onSelectTrack: (track: ConsultancyTrack) => void;
}

export function ConsultancyPage({
  consultancySection,
  programs,
  contact,
  whatsappNumber,
  isAdmin = false,
  heroImage,
  editMode,
  onUpdateConsultancySection,
  onUpdateHeroImage,
  onOpenOwnerInbox,
  onOpenPortalRequest,
  selectedTrack,
  onSelectTrack,
}: ConsultancyPageProps) {
  const handlePickTrack = (track: ConsultancyTrack) => {
    onSelectTrack(track);
    const formEl = document.getElementById('consultancy-booking-form');
    if (formEl) {
      formEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div>
      <section className="pb-12">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="font-editorial text-[clamp(2.15rem,3.8vw,3.25rem)] font-semibold leading-[1.08] tracking-tight text-[#0F172A] [text-wrap:balance] dark:text-[#F8FAFC]">
              <EditableText
                value={consultancySection.headline}
                onChange={(val) =>
                  onUpdateConsultancySection({
                    ...consultancySection,
                    headline: val,
                  })
                }
                editMode={editMode}
                multiline
                ariaLabel="Consultancy headline"
              />
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-[1.65] text-[#475569] dark:text-slate-300">
              <EditableText
                value={consultancySection.intro}
                onChange={(val) =>
                  onUpdateConsultancySection({
                    ...consultancySection,
                    intro: val,
                  })
                }
                editMode={editMode}
                multiline
                ariaLabel="Consultancy intro"
              />
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white p-2 shadow-sm dark:border-slate-800 dark:bg-[#111C2D]">
              <div className="h-full w-full overflow-hidden rounded-xl">
                <EditableImage
                  src={heroImage}
                  alt="University library study hall architecture"
                  onChange={onUpdateHeroImage}
                  editMode={editMode}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 4 Core Consultancy Pillars / Services */}
        <div className="mt-12">
          <div className="mb-6">
            <p className="font-mono text-xs font-medium tracking-wider text-[#475569] dark:text-slate-400">
              01 — CONSULTANCY PILLARS &amp; SERVICES
            </p>
            <h2 className="mt-2 font-editorial text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl dark:text-[#F8FAFC]">
              Four Core Advisory Pillars
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {consultancySection.services.map((service, idx) => {
              const formattedIdx = idx + 1 < 10 ? `0${idx + 1}` : String(idx + 1);
              return (
                <article
                  key={service.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.05)] transition-colors duration-150 hover:border-[#D6D1C8] sm:p-7 dark:border-slate-800 dark:bg-[#111C2D] dark:hover:border-slate-700"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                      <span className="font-semibold text-[var(--accent-primary)]">
                        {formattedIdx} · {service.track}
                      </span>
                      <span className="text-[var(--accent-secondary)]">
                        {service.tag}
                      </span>
                    </div>

                    <h3 className="mt-3 font-editorial text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                      <EditableText
                        value={service.title}
                        onChange={(val) => {
                          const nextServices = consultancySection.services.map(
                            (s) => (s.id === service.id ? { ...s, title: val } : s),
                          );
                          onUpdateConsultancySection({
                            ...consultancySection,
                            services: nextServices,
                          });
                        }}
                        editMode={editMode}
                        multiline
                        ariaLabel={`${service.title} title`}
                      />
                    </h3>

                    <p className="mt-3 text-sm leading-[1.65] text-[#475569] dark:text-slate-300">
                      <EditableText
                        value={service.description}
                        onChange={(val) => {
                          const nextServices = consultancySection.services.map(
                            (s) =>
                              s.id === service.id
                                ? { ...s, description: val }
                                : s,
                          );
                          onUpdateConsultancySection({
                            ...consultancySection,
                            services: nextServices,
                          });
                        }}
                        editMode={editMode}
                        multiline
                        ariaLabel={`${service.title} description`}
                      />
                    </p>
                  </div>

                  <div className="mt-6 border-t border-[#E5E2DC] pt-4 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => handlePickTrack(service.track)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] transition-colors hover:text-[var(--accent-primary-hover)]"
                    >
                      <span>Inquire About This Service</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Mentorship Tracks & Deliverables */}
        <div className="mt-14 border-t border-[#E5E2DC] pt-12 dark:border-slate-800">
          <div className="mb-6">
            <p className="font-mono text-xs font-medium tracking-wider text-[#475569] dark:text-slate-400">
              02 — MENTORSHIP TRACKS
            </p>
            <h2 className="mt-2 font-editorial text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl dark:text-[#F8FAFC]">
              Structured Cohorts &amp; Deliverables
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {programs.map((program, idx) => {
              const isSelected = selectedTrack === program.track;
              return (
                <article
                  key={program.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.05)] transition-colors duration-150 dark:bg-[#111C2D] ${
                    isSelected
                      ? 'border-[var(--accent-primary)]'
                      : 'border-[#E5E2DC] hover:border-[#D6D1C8] dark:border-slate-800 dark:hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between font-mono text-xs text-[#64748B] dark:text-slate-400">
                      <span className="font-semibold text-[var(--accent-primary)]">
                        0{idx + 1} · {program.track}
                      </span>
                      <span className="text-[var(--accent-secondary)]">
                        {program.duration}
                      </span>
                    </div>

                    <h3 className="mt-4 font-editorial text-xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                      {program.title}
                    </h3>

                    <p className="mt-1.5 font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                      For {program.audience}
                    </p>

                    <p className="mt-4 text-sm leading-[1.65] text-[#475569] dark:text-slate-300">
                      {program.description}
                    </p>

                    <ul className="mt-6 space-y-2.5 border-t border-[#E5E2DC] pt-5 text-xs leading-relaxed text-[#334155] dark:border-slate-800 dark:text-slate-300">
                      {program.deliverables.map((deliverable) => (
                        <li key={deliverable} className="flex items-start gap-2.5">
                          <Check
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                            aria-hidden="true"
                          />
                          <span>{deliverable}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8 pt-2">
                    <button
                      type="button"
                      onClick={() => handlePickTrack(program.track)}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors ${
                        isSelected
                          ? 'bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)]'
                          : 'border border-[#E5E2DC] bg-[#F8F7F4] text-[#0F172A] hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      <span>Book {program.track}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <ConsultancyContactSection
        contact={contact}
        whatsappNumber={whatsappNumber}
        isAdmin={isAdmin}
        onOpenOwnerInbox={onOpenOwnerInbox}
        onOpenPortalRequest={onOpenPortalRequest}
        sectionId="consultancy-booking-form"
        preselectedTrack={selectedTrack}
      />
    </div>
  );
}
