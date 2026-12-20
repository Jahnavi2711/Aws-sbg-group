import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { Calendar, Check, Clock, ExternalLink, MapPin, Search, Users, X } from "lucide-react";
import { PageHeader } from "../components/common/PageHeader";
import { EmptyState, ErrorState, LoadingState, useSeoTitle } from "../components/common/StateViews";
import { useUniverse } from "../context/UniverseContext";
import type { EventItem } from "../types/universe";

export function EventsPage() {
  useSeoTitle("Events", "Upcoming and past workshops, AWS certification study jams, and hackathons at Ramdeobaba University, Nagpur.");
  const { data, loading, error, refreshUniverse, memberUser, toggleEventRsvp } = useUniverse();

  const [tab, setTab] = useState<"all" | "upcoming" | "past">("all");
  const [query, setQuery] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [rsvpBusyId, setRsvpBusyId] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedEvent(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (loading && !data) return <div className="mx-auto max-w-7xl px-4 py-12"><LoadingState /></div>;
  if (error && !data) return <div className="mx-auto max-w-7xl px-4 py-12"><ErrorState message={error} onRetry={refreshUniverse} /></div>;
  if (!data) return null;

  const filtered = data.events.filter((evt) => {
    const matchTab = tab === "all" || evt.status === tab;
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      evt.title.toLowerCase().includes(q) ||
      evt.category.toLowerCase().includes(q) ||
      evt.description.toLowerCase().includes(q);
    return matchTab && matchQuery;
  });

  const handleRsvp = async (eventId: string) => {
    setRsvpBusyId(eventId);
    try {
      await toggleEventRsvp(eventId);
    } finally {
      setRsvpBusyId(null);
    }
  };

  const modalEvent = selectedEvent
    ? data.events.find((e) => e.id === selectedEvent.id) ?? selectedEvent
    : null;

  return (
    <div>
      <PageHeader
        eyebrow="Campus Calendar"
        title="Cloud Workshops, Study Jams & Events"
        description="Browse upcoming sessions and past campus event archives. Sign in to reserve seats directly or register via external links."
      />

      <section className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Event status filter">
            {(["all", "upcoming", "past"] as const).map((status) => (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={tab === status}
                onClick={() => setTab(status)}
                className={`rounded-xl px-4 py-2 font-display text-sm font-semibold capitalize transition ${
                  tab === status
                    ? "bg-aws-orange text-navy-950"
                    : "border border-white/15 bg-white/5 text-slate-300 hover:border-aws-blue"
                }`}
              >
                {status === "all" ? "All Events" : `${status} Events`}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search events or topics..."
              aria-label="Search events"
              className="input-universe pl-10"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No Matching Events"
            description="Try switching between Upcoming and Past tabs or clearing your search filter."
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((evt) => {
              const isRsvped = Boolean(memberUser?.rsvpEventIds.includes(evt.id));
              const attendees = evt.registeredAttendees || [];
              const registeredCount = evt.registeredCount ?? attendees.length;
              return (
                <article key={evt.id} className="glass-card-hover flex flex-col overflow-hidden">
                  <div className="relative h-44 w-full overflow-hidden bg-navy-850">
                    <img
                      src={evt.imageUrl || "/assets/placeholders/event-workshop.jpg"}
                      alt={evt.title}
                      onError={(e) => {
                        e.currentTarget.src = "/assets/placeholders/event-workshop.jpg";
                      }}
                      className="h-full w-full object-cover"
                    />
                    <span
                      className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase ${
                        evt.status === "upcoming"
                          ? "bg-aws-emerald/20 text-aws-emerald backdrop-blur-md"
                          : "bg-slate-800/80 text-slate-300 backdrop-blur-md"
                      }`}
                    >
                      {evt.status}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-aws-blue/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-aws-blue">
                        {evt.category}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-aws-emerald">
                        <Users className="h-3.5 w-3.5" />
                        {registeredCount} Registered
                      </span>
                    </div>

                    <h2 className="mt-3 font-display text-xl font-bold text-white">{evt.title}</h2>
                    <p className="mt-2 line-clamp-3 text-sm text-slate-300">{evt.description}</p>

                    <div className="mt-4 space-y-1.5 rounded-xl border border-white/10 bg-navy-950/60 p-3 text-xs text-slate-300">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 text-aws-orange" />
                        <span>{evt.date}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 text-aws-blue" />
                        <span>{evt.time}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-aws-purple" />
                        <span>{evt.venue}</span>
                      </div>
                    </div>

                    {/* Already Registered Preview (visible even before registering) */}
                    <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono uppercase tracking-wider text-slate-400">
                          Already Registered ({registeredCount})
                        </span>
                        <span className="font-mono text-slate-500">{evt.capacityLabel}</span>
                      </div>
                      {attendees.length > 0 ? (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {attendees.slice(0, 3).map((person, idx) => (
                            <span
                              key={`${evt.id}-att-${idx}`}
                              className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-navy-900/90 px-2 py-0.5 text-[11px] text-slate-200"
                            >
                              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-aws-orange/25 font-mono text-[9px] font-bold text-aws-orange">
                                {person.name.charAt(0).toUpperCase()}
                              </span>
                              <span className="max-w-[110px] truncate">{person.name}</span>
                            </span>
                          ))}
                          {attendees.length > 3 && (
                            <button
                              type="button"
                              onClick={() => setSelectedEvent(evt)}
                              className="font-mono text-[11px] text-aws-blue hover:underline"
                            >
                              +{attendees.length - 3} more
                            </button>
                          )}
                        </div>
                      ) : (
                        <p className="mt-1 text-[11px] text-slate-500">
                          No registrations yet — be the first to join!
                        </p>
                      )}
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedEvent(evt)}
                        className="btn-aws-secondary px-3.5 py-2 text-xs"
                      >
                        Details
                      </button>

                      {evt.status === "upcoming" &&
                        (memberUser ? (
                          <button
                            type="button"
                            disabled={rsvpBusyId === evt.id}
                            onClick={() => void handleRsvp(evt.id)}
                            className={
                              isRsvped
                                ? "inline-flex items-center gap-1.5 rounded-xl border border-aws-emerald/50 bg-aws-emerald/15 px-3.5 py-2 font-display text-xs font-bold text-aws-emerald"
                                : "btn-aws-primary px-3.5 py-2 text-xs"
                            }
                          >
                            {isRsvped ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                Registered
                              </>
                            ) : rsvpBusyId === evt.id ? (
                              "Registering..."
                            ) : (
                              "Register"
                            )}
                          </button>
                        ) : (
                          <Link to="/login" className="btn-aws-primary px-3.5 py-2 text-xs">
                            Sign In to Register
                          </Link>
                        ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Event Details Modal */}
      {modalEvent &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-modal-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedEvent(null);
            }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
          <div className="glass-card relative max-h-[90vh] w-full max-w-xl overflow-y-auto border-aws-blue/40 p-6 sm:p-8">
            <button
              type="button"
              onClick={() => setSelectedEvent(null)}
              aria-label="Close event details"
              className="absolute right-4 top-4 rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="font-mono text-xs uppercase text-aws-orange">
              {modalEvent.category} • {modalEvent.status}
            </span>
            <h2 id="event-modal-title" className="mt-2 font-display text-2xl font-bold text-white">
              {modalEvent.title}
            </h2>
            <div className="mt-4 h-48 w-full overflow-hidden rounded-xl border border-white/10 bg-navy-950">
              <img
                src={modalEvent.imageUrl || "/assets/placeholders/event-workshop.jpg"}
                alt={modalEvent.title}
                onError={(e) => {
                  e.currentTarget.src = "/assets/placeholders/event-workshop.jpg";
                }}
                className="h-full w-full object-cover"
              />
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              {modalEvent.description}
            </p>

            {modalEvent.highlights.length > 0 && (
              <div className="mt-5">
                <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-aws-blue">
                  Session Highlights
                </h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-300">
                  {modalEvent.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Full Registered Attendees List */}
            <div className="mt-5 rounded-xl border border-white/10 bg-navy-950/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-wider text-aws-emerald">
                  <Users className="h-4 w-4" />
                  Registered Students ({modalEvent.registeredCount ?? 0})
                </h3>
                <span className="font-mono text-[11px] text-slate-400">
                  {modalEvent.capacityLabel}
                </span>
              </div>
              {(modalEvent.registeredAttendees || []).length > 0 ? (
                <ul className="mt-3 max-h-40 space-y-2 overflow-y-auto pr-1 text-xs">
                  {(modalEvent.registeredAttendees || []).map((person, idx) => (
                    <li
                      key={`${modalEvent.id}-modal-att-${idx}`}
                      className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2"
                    >
                      <span className="font-semibold text-white">{person.name}</span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {person.department} • {person.year}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-slate-400">
                  No students registered yet. Be the first to register!
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              {modalEvent.status === "upcoming" &&
                (memberUser ? (
                  <button
                    type="button"
                    disabled={rsvpBusyId === modalEvent.id}
                    onClick={() => void handleRsvp(modalEvent.id)}
                    className={
                      memberUser.rsvpEventIds.includes(modalEvent.id)
                        ? "inline-flex items-center gap-1.5 rounded-xl border border-aws-emerald/50 bg-aws-emerald/15 px-4 py-2 font-display text-xs font-bold text-aws-emerald"
                        : "btn-aws-primary"
                    }
                  >
                    {memberUser.rsvpEventIds.includes(modalEvent.id) ? (
                      <>
                        <Check className="h-4 w-4" />
                        Registered
                      </>
                    ) : rsvpBusyId === modalEvent.id ? (
                      "Registering..."
                    ) : (
                      "Register"
                    )}
                  </button>
                ) : (
                  <Link to="/login" className="btn-aws-primary">
                    Sign In to Register
                  </Link>
                ))}
              {modalEvent.registrationUrl && modalEvent.status === "upcoming" && (
                <a
                  href={modalEvent.registrationUrl}
                  target={modalEvent.registrationUrl.startsWith("http") ? "_blank" : undefined}
                  rel={modalEvent.registrationUrl.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="btn-aws-secondary"
                >
                  External Reg Link
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="btn-aws-secondary"
              >
                Close
              </button>
            </div>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
}
