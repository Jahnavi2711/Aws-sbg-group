import React, { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Calendar,
  FileText,
  Handshake,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  Mic,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { ClickableImage } from "../../components/common/ClickableImage";
import { ErrorState, LoadingState } from "../../components/common/StateViews";
import { useUniverse } from "../../context/UniverseContext";
import { api } from "../../lib/api";
import type {
  AdminOverviewData,
  AnnouncementItem,
  CollaboratorItem,
  EventItem,
  SpeakerItem,
  TeamMemberItem,
  TeamSection,
} from "../../types/universe";

type AdminTab =
  | "homepage"
  | "events"
  | "announcements"
  | "speakers"
  | "team"
  | "collaborators"
  | "inquiries"
  | "contacts"
  | "users";

export function AdminDashboard() {
  const { user, logout, refreshUniverse } = useUniverse();
  const [tab, setTab] = useState<AdminTab>("events");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  const canEditCore = Boolean(user);

  const notify = (msg: string) => {
    setActionError(null);
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const runAction = async (fn: () => Promise<void>, successMsg: string) => {
    try {
      setActionError(null);
      await fn();
      await Promise.all([loadOverview(), refreshUniverse()]);
      notify(successMsg);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Operation failed.");
    }
  };

  const loadOverview = useCallback(async () => {
    try {
      setError(null);
      const data = await api.getAdminOverview();
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load admin overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    const syncOverview = () => {
      if (document.visibilityState === "hidden") return;
      void loadOverview();
    };
    window.addEventListener("focus", syncOverview);
    document.addEventListener("visibilitychange", syncOverview);
    const intervalId = window.setInterval(syncOverview, 12_000);
    return () => {
      window.removeEventListener("focus", syncOverview);
      document.removeEventListener("visibilitychange", syncOverview);
      window.clearInterval(intervalId);
    };
  }, [loadOverview]);

  const syncAll = async (msg: string) => {
    await Promise.all([loadOverview(), refreshUniverse()]);
    notify(msg);
  };

  const uploadAssetImage = async (
    file: File,
    onUploaded: (url: string) => void,
    successMessage: string
  ) => {
    setUploadingMedia(true);
    setActionError(null);
    try {
      const saved = await api.uploadMedia(file);
      onUploaded(saved.url);
      await Promise.all([loadOverview(), refreshUniverse()]);
      notify(successMessage);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploadingMedia(false);
    }
  };

  // Wrap forms cleanly using runAction where needed
  void runAction;

  // =========================================================
  // Homepage & About Form State
  // =========================================================
  const [hpDraft, setHpDraft] = useState<AdminOverviewData["homepage"] | null>(null);
  const [aboutDraft, setAboutDraft] = useState<AdminOverviewData["about"] | null>(null);

  useEffect(() => {
    if (overview) {
      setHpDraft(overview.homepage);
      setAboutDraft(overview.about);
    }
  }, [overview]);

  // =========================================================
  // Collection Form Drafts
  // =========================================================
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [eventForm, setEventForm] = useState<Omit<EventItem, "id">>({
    title: "",
    status: "upcoming",
    category: "Workshop",
    date: "",
    time: "",
    venue: "",
    description: "",
    highlights: [],
    registrationUrl: "",
    imageUrl: "/assets/placeholders/event-workshop.jpg",
    capacityLabel: "Open Registration",
    featured: true,
  });
  const [eventHighlightsText, setEventHighlightsText] = useState("");

  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [annForm, setAnnForm] = useState<Omit<AnnouncementItem, "id">>({
    title: "",
    category: "General",
    pinned: false,
    date: "",
    summary: "",
    body: "",
  });

  const [editingSpkId, setEditingSpkId] = useState<string | null>(null);
  const [spkForm, setSpkForm] = useState<Omit<SpeakerItem, "id">>({
    name: "",
    role: "",
    organization: "",
    bio: "",
    expertise: [],
    sessionTitle: "",
    sessionDetails: "",
    imageUrl: "/assets/placeholders/avatar-member.jpg",
    socials: { linkedin: "", github: "", twitter: "", website: "" },
  });
  const [spkExpertiseText, setSpkExpertiseText] = useState("");

  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [teamFilter, setTeamFilter] = useState<"all" | TeamSection>("all");
  const [teamForm, setTeamForm] = useState<Omit<TeamMemberItem, "id">>({
    section: "member",
    name: "",
    role: "",
    department: "",
    yearOrDesignation: "",
    bio: "",
    imageUrl: "",
    socials: { linkedin: "", github: "", email: "" },
  });

  const [editingCollabId, setEditingCollabId] = useState<string | null>(null);
  const [collabForm, setCollabForm] = useState<Omit<CollaboratorItem, "id">>({
    name: "",
    tier: "Industry Partner",
    description: "",
    websiteUrl: "",
    logoUrl: "",
  });

  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [userSearch, setUserSearch] = useState("");

  if (loading && !overview) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <LoadingState label="Loading Admin Control Plane..." />
      </div>
    );
  }

  if (error && !overview) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <ErrorState message={error} onRetry={loadOverview} />
      </div>
    );
  }

  if (!overview) return null;

  const TABS: Array<{ id: AdminTab; label: string; icon: React.ReactNode; count?: number }> = [
    { id: "homepage", label: "Homepage & About", icon: <FileText className="h-4 w-4" /> },
    { id: "events", label: "Events", icon: <Calendar className="h-4 w-4" />, count: overview.events.length },
    { id: "announcements", label: "Announcements", icon: <Megaphone className="h-4 w-4" />, count: overview.announcements.length },
    { id: "speakers", label: "Speakers", icon: <Mic className="h-4 w-4" />, count: overview.speakers.length },
    { id: "team", label: "Faculty & Team", icon: <Users className="h-4 w-4" />, count: overview.team.length },
    { id: "collaborators", label: "Collaborators", icon: <Handshake className="h-4 w-4" />, count: overview.collaborators.length },
    { id: "inquiries", label: "Partner Inquiries", icon: <Handshake className="h-4 w-4" />, count: overview.collaboratorInquiries.length },
    { id: "contacts", label: "Contact Inbox", icon: <Mail className="h-4 w-4" />, count: overview.contactMessages.length },
    { id: "users", label: "Users & Logins", icon: <UserCheck className="h-4 w-4" />, count: (overview.memberUsers || []).length },
  ];

  const activeTab = TABS.find((t) => t.id === tab) ?? TABS[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="glass-card mb-4 flex flex-wrap items-center justify-between gap-4 border-aws-purple/35 p-5 sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-aws-purple/20 px-3 py-0.5 font-mono text-xs font-semibold text-purple-200">
              <ShieldCheck className="h-3.5 w-3.5 text-aws-purple" />
              Authorized Admin
            </span>
            <span className="font-mono text-xs text-slate-400">{user?.email}</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold text-white">
            AWS Student Builder Group — Admin CMS
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open admin sections menu"
            aria-expanded={drawerOpen}
            aria-controls="admin-offcanvas-nav"
            className="btn-aws-secondary border-aws-blue/40 hover:border-aws-blue"
          >
            <Menu className="h-4 w-4 text-aws-blue" />
            Admin Menu
          </button>

          <button type="button" onClick={() => void logout()} className="btn-aws-secondary">
            <LogOut className="h-4 w-4 text-aws-orange" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Active Section Indicator Strip */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-navy-900/65 px-4 py-2.5 backdrop-blur-md">
        <div className="flex items-center gap-2.5 text-sm">
          <span className="text-aws-orange">{activeTab.icon}</span>
          <span className="font-mono text-xs uppercase tracking-wider text-slate-400">
            Active Section:
          </span>
          <span className="font-display font-semibold text-white">{activeTab.label}</span>
          {typeof activeTab.count === "number" && (
            <span className="rounded-md bg-aws-orange/20 px-2 py-0.5 font-mono text-xs font-bold text-aws-orange">
              {activeTab.count}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="font-mono text-xs font-semibold text-aws-blue transition hover:text-aws-orange"
        >
          Switch Task →
        </button>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-xl border border-aws-emerald/50 bg-navy-900/95 px-4 py-3 text-sm font-medium text-aws-emerald shadow-xl backdrop-blur-md"
        >
          {toast}
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200"
        >
          {actionError}
        </div>
      )}

      {/* Offcanvas Vertical Admin Navbar (portaled to body so Navbar/Footer never overlap it) */}
      {typeof document !== "undefined" &&
        createPortal(
          <div
            className={`fixed inset-0 z-[90] transition-opacity duration-300 ${
              drawerOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
            }`}
            aria-hidden={!drawerOpen}
          >
            <div
              onClick={() => setDrawerOpen(false)}
              className="absolute inset-0 bg-navy-950/75 backdrop-blur-sm"
            />

            <aside
              id="admin-offcanvas-nav"
              role="dialog"
              aria-modal="true"
              aria-label="Admin Tasks Navigation"
              className={`relative flex h-dvh w-80 max-w-[85vw] flex-col border-r border-white/15 bg-navy-950/95 p-4 text-slate-100 shadow-2xl backdrop-blur-xl transition-transform duration-300 ease-out ${
                drawerOpen ? "translate-x-0" : "-translate-x-full"
              }`}
            >
              <div className="mb-3 flex shrink-0 items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-aws-orange">
                    Admin Tasks
                  </p>
                  <p className="text-xs text-slate-400">Select a CMS section</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close admin tasks menu"
                  className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-300 transition hover:border-aws-orange/50 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav aria-label="Admin sections" className="flex flex-1 flex-col gap-1 overflow-y-auto pr-1">
                {TABS.map((t) => {
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-current={active ? "page" : undefined}
                      onClick={() => {
                        setTab(t.id);
                        setDrawerOpen(false);
                      }}
                      className={`group flex w-full shrink-0 items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2 text-left text-sm font-semibold transition-all ${
                        active
                          ? "border-aws-orange/60 bg-gradient-to-r from-aws-orange/20 via-aws-orange/10 to-aws-blue/10 text-white shadow-[inset_3px_0_0_0_#FF9900]"
                          : "border-transparent bg-transparent text-slate-300 hover:border-white/10 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={
                            active ? "text-aws-orange" : "text-slate-400 group-hover:text-aws-blue"
                          }
                        >
                          {t.icon}
                        </span>
                        <span className="truncate">{t.label}</span>
                      </span>
                      {typeof t.count === "number" && (
                        <span
                          className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[11px] ${
                            active
                              ? "bg-aws-orange font-bold text-navy-950"
                              : "bg-white/10 text-slate-300"
                          }`}
                        >
                          {t.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </aside>
          </div>,
          document.body
        )}

      {/* =========================================================
         TAB 1: Homepage & About
         ========================================================= */}
      {tab === "homepage" && hpDraft && aboutDraft && (
        <div className="grid gap-8 lg:grid-cols-2">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.updateHomepage(hpDraft);
              await syncAll("Homepage content updated.");
            }}
            className="glass-card space-y-4 p-6"
          >
            <h2 className="font-display text-xl font-bold text-white">Homepage Content</h2>
            <div>
              <label className="label-universe">Universe Title</label>
              <input
                type="text"
                value={hpDraft.universeTitle}
                onChange={(e) => setHpDraft({ ...hpDraft, universeTitle: e.target.value })}
                className="input-universe"
                disabled={!canEditCore}
              />
            </div>
            <div>
              <label className="label-universe">Hero Badge</label>
              <input
                type="text"
                value={hpDraft.heroBadge}
                onChange={(e) => setHpDraft({ ...hpDraft, heroBadge: e.target.value })}
                className="input-universe"
                disabled={!canEditCore}
              />
            </div>
            <div>
              <label className="label-universe">Universe Subtitle</label>
              <textarea
                rows={3}
                value={hpDraft.universeSubtitle}
                onChange={(e) => setHpDraft({ ...hpDraft, universeSubtitle: e.target.value })}
                className="input-universe"
                disabled={!canEditCore}
              />
            </div>
            <div>
              <label className="label-universe">Mission Highlight</label>
              <textarea
                rows={2}
                value={hpDraft.missionHighlight}
                onChange={(e) => setHpDraft({ ...hpDraft, missionHighlight: e.target.value })}
                className="input-universe"
                disabled={!canEditCore}
              />
            </div>
            <div>
              <label className="label-universe">Collaborator Callout Title</label>
              <input
                type="text"
                value={hpDraft.featuredCalloutTitle}
                onChange={(e) => setHpDraft({ ...hpDraft, featuredCalloutTitle: e.target.value })}
                className="input-universe"
                disabled={!canEditCore}
              />
            </div>
            <div>
              <label className="label-universe">Collaborator Callout Body</label>
              <textarea
                rows={2}
                value={hpDraft.featuredCalloutBody}
                onChange={(e) => setHpDraft({ ...hpDraft, featuredCalloutBody: e.target.value })}
                className="input-universe"
                disabled={!canEditCore}
              />
            </div>
            <div>
              <label className="label-universe">Homepage Stats (4 highlight pills)</label>
              <div className="space-y-2">
                {hpDraft.stats.map((st, idx) => (
                  <div key={idx} className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={st.value}
                      placeholder="Value (e.g. 4 Tracks)"
                      onChange={(e) => {
                        const next = [...hpDraft.stats];
                        next[idx] = { ...next[idx], value: e.target.value };
                        setHpDraft({ ...hpDraft, stats: next });
                      }}
                      className="input-universe py-1.5 text-xs"
                      disabled={!canEditCore}
                    />
                    <input
                      type="text"
                      value={st.label}
                      placeholder="Label"
                      onChange={(e) => {
                        const next = [...hpDraft.stats];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setHpDraft({ ...hpDraft, stats: next });
                      }}
                      className="input-universe py-1.5 text-xs"
                      disabled={!canEditCore}
                    />
                  </div>
                ))}
              </div>
            </div>
            <button type="submit" disabled={!canEditCore} className="btn-aws-primary">
              Save Homepage Content
            </button>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.updateAbout(aboutDraft);
              await syncAll("About page content updated.");
            }}
            className="glass-card space-y-4 p-6"
          >
            <h2 className="font-display text-xl font-bold text-white">About Page Content</h2>
            <div>
              <label className="label-universe">Mission</label>
              <textarea
                rows={3}
                value={aboutDraft.mission}
                onChange={(e) => setAboutDraft({ ...aboutDraft, mission: e.target.value })}
                className="input-universe"
                disabled={!canEditCore}
              />
            </div>
            <div>
              <label className="label-universe">Vision</label>
              <textarea
                rows={3}
                value={aboutDraft.vision}
                onChange={(e) => setAboutDraft({ ...aboutDraft, vision: e.target.value })}
                className="input-universe"
                disabled={!canEditCore}
              />
            </div>
            <div>
              <label className="label-universe">Campus Context</label>
              <textarea
                rows={2}
                value={aboutDraft.campusContext}
                onChange={(e) => setAboutDraft({ ...aboutDraft, campusContext: e.target.value })}
                className="input-universe"
                disabled={!canEditCore}
              />
            </div>
            <div>
              <label className="label-universe">Objectives (one per line)</label>
              <textarea
                rows={5}
                value={aboutDraft.objectives.join("\n")}
                onChange={(e) =>
                  setAboutDraft({ ...aboutDraft, objectives: e.target.value.split("\n") })
                }
                className="input-universe"
                disabled={!canEditCore}
              />
            </div>
            <button type="submit" disabled={!canEditCore} className="btn-aws-primary">
              Save About Content
            </button>
          </form>
        </div>
      )}

      {/* =========================================================
         TAB 2: Events CRUD
         ========================================================= */}
      {tab === "events" && (
        <div className="grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const payload = {
                ...eventForm,
                highlights: eventHighlightsText
                  .split("\n")
                  .map((s) => s.trim())
                  .filter(Boolean),
              };
              if (editingEventId) {
                await runAction(
                  () => api.updateEvent(editingEventId, payload).then(() => undefined),
                  "Event updated."
                );
              } else {
                await runAction(
                  () => api.createEvent(payload).then(() => undefined),
                  "Event created."
                );
              }
              setEditingEventId(null);
              setEventForm({
                title: "",
                status: "upcoming",
                category: "Workshop",
                date: "",
                time: "",
                venue: "",
                description: "",
                highlights: [],
                registrationUrl: "",
                imageUrl: "/assets/placeholders/event-workshop.jpg",
                capacityLabel: "Open Registration",
                featured: true,
              });
              setEventHighlightsText("");
            }}
            className="glass-card space-y-3 p-6 lg:col-span-5"
          >
            <h2 className="font-display text-xl font-bold text-white">
              {editingEventId ? "Edit Event" : "Add New Event"}
            </h2>
            <div>
              <label className="label-universe">Event Title</label>
              <input
                required
                type="text"
                value={eventForm.title}
                onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                className="input-universe"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="label-universe">Status</label>
                <select
                  value={eventForm.status}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, status: e.target.value as EventItem["status"] })
                  }
                  className="input-universe"
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="past">Past</option>
                </select>
              </div>
              <div>
                <label className="label-universe">Category</label>
                <select
                  value={eventForm.category}
                  onChange={(e) =>
                    setEventForm({
                      ...eventForm,
                      category: e.target.value as EventItem["category"],
                    })
                  }
                  className="input-universe"
                >
                  <option value="Workshop">Workshop</option>
                  <option value="Study Jam">Study Jam</option>
                  <option value="Hackathon">Hackathon</option>
                  <option value="Community Talk">Community Talk</option>
                  <option value="Cloud Camp">Cloud Camp</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="label-universe">Date</label>
                <input
                  required
                  type="text"
                  value={eventForm.date}
                  onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                  placeholder="e.g. Feb 22, 2027"
                  className="input-universe"
                />
              </div>
              <div>
                <label className="label-universe">Time</label>
                <input
                  required
                  type="text"
                  value={eventForm.time}
                  onChange={(e) => setEventForm({ ...eventForm, time: e.target.value })}
                  placeholder="2:30 PM – 4:30 PM IST"
                  className="input-universe"
                />
              </div>
            </div>
            <div>
              <label className="label-universe">Venue</label>
              <input
                required
                type="text"
                value={eventForm.venue}
                onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
                className="input-universe"
              />
            </div>
            <div>
              <label className="label-universe">Registration URL</label>
              <input
                type="text"
                value={eventForm.registrationUrl}
                onChange={(e) => setEventForm({ ...eventForm, registrationUrl: e.target.value })}
                placeholder="https://..."
                className="input-universe"
              />
            </div>
            <div>
              <label className="label-universe">Event Image (Upload, Pick, or Paste URL)</label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={eventForm.imageUrl}
                  onChange={(e) => setEventForm({ ...eventForm, imageUrl: e.target.value })}
                  placeholder="/uploads/... or https://..."
                  className="input-universe min-w-0 flex-1"
                />
                <div className="flex gap-2">
                  <label className="btn-aws-secondary cursor-pointer px-3 py-2 text-xs">
                    <Upload className="h-3.5 w-3.5 text-aws-orange" />
                    {uploadingMedia ? "Uploading..." : "Upload"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingMedia}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        await uploadAssetImage(
                          file,
                          (url) => setEventForm((prev) => ({ ...prev, imageUrl: url })),
                          "Event image uploaded and attached!"
                        );
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              </div>
              {eventForm.imageUrl && (
                <div className="mt-2 h-24 w-full overflow-hidden rounded-xl border border-white/10 bg-navy-950">
                  <ClickableImage
                    src={eventForm.imageUrl}
                    fallbackSrc="/assets/placeholders/event-workshop.jpg"
                    alt="Event preview"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
            </div>
            <div>
              <label className="label-universe">Description</label>
              <textarea
                required
                rows={3}
                value={eventForm.description}
                onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                className="input-universe"
              />
            </div>
            <div>
              <label className="label-universe">Highlights (one per line)</label>
              <textarea
                rows={3}
                value={eventHighlightsText}
                onChange={(e) => setEventHighlightsText(e.target.value)}
                className="input-universe"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button type="submit" disabled={!canEditCore} className="btn-aws-primary flex-1">
                <Plus className="h-4 w-4" />
                {editingEventId ? "Update Event" : "Create Event"}
              </button>
              {editingEventId && (
                <button
                  type="button"
                  onClick={() => setEditingEventId(null)}
                  className="btn-aws-secondary"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="space-y-4 lg:col-span-7">
            <div className="glass-card flex flex-wrap items-center justify-between gap-3 border-aws-emerald/30 px-5 py-3.5">
              <div className="flex items-center gap-2.5 text-sm">
                <Users className="h-4 w-4 text-aws-emerald" />
                <span className="font-semibold text-white">Event Registrations Summary</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(() => {
                  const regs = overview.eventRegistrations || [];
                  const activeRegs = regs.filter((r) => r.status !== "cancelled");
                  const cancelledRegsAll = regs.filter((r) => r.status === "cancelled");
                  const legacyCount = (overview.memberUsers || []).reduce((acc, u) => {
                    const missing = (u.rsvpEventIds || []).filter(
                      (eid) => !activeRegs.some((r) => r.eventId === eid && r.userId === u.id)
                    );
                    return acc + missing.length;
                  }, 0);
                  return (
                    <>
                      <span className="rounded-lg bg-aws-emerald/15 px-3 py-1 font-mono text-xs font-bold text-aws-emerald">
                        {activeRegs.length + legacyCount} active
                      </span>
                      {cancelledRegsAll.length > 0 && (
                        <span className="rounded-lg bg-amber-500/15 px-3 py-1 font-mono text-xs font-bold text-amber-300">
                          {cancelledRegsAll.length} cancelled
                        </span>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>

            {overview.events.map((evt) => {
              const allEventRegs = (overview.eventRegistrations || []).filter(
                (r) => r.eventId === evt.id
              );
              const detailedRegs = allEventRegs.filter((r) => r.status !== "cancelled");
              const cancelledRegs = allEventRegs.filter((r) => r.status === "cancelled");
              const regUserIds = new Set(detailedRegs.map((r) => r.userId));
              const legacyUsers = (overview.memberUsers || []).filter(
                (u) => u.rsvpEventIds.includes(evt.id) && !regUserIds.has(u.id)
              );
              const totalRegistered = detailedRegs.length + legacyUsers.length;

              return (
                <div key={evt.id} className="glass-card space-y-3 p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-aws-orange">
                          {evt.status.toUpperCase()} • {evt.category} • {evt.date}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                            totalRegistered > 0
                              ? "bg-aws-emerald/20 text-aws-emerald"
                              : "bg-white/10 text-slate-400"
                          }`}
                        >
                          <Users className="h-3 w-3" />
                          {totalRegistered} Registered
                        </span>
                        {cancelledRegs.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                            {cancelledRegs.length} Cancelled
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 font-display text-lg font-bold text-white">{evt.title}</h3>
                      <p className="mt-1 text-xs text-slate-400">{evt.venue}</p>
                    </div>
                    {canEditCore && (
                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEventId(evt.id);
                            const {
                              id: _id,
                              registeredCount: _rc,
                              registeredAttendees: _ra,
                              ...rest
                            } = evt;
                            setEventForm(rest);
                            setEventHighlightsText(evt.highlights.join("\n"));
                          }}
                          className="rounded-lg border border-white/15 p-2 text-slate-300 hover:border-aws-blue"
                          aria-label={`Edit ${evt.title}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await api.deleteEvent(evt.id);
                            await syncAll("Event deleted.");
                          }}
                          className="rounded-lg border border-red-500/30 p-2 text-red-400 hover:bg-red-500/15"
                          aria-label={`Delete ${evt.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Active Registered Students */}
                  <div className="rounded-xl border border-white/10 bg-navy-950/60 p-3">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Registered Students ({totalRegistered})
                    </p>
                    {totalRegistered > 0 ? (
                      <div className="mt-2 max-h-56 space-y-2 overflow-y-auto pr-1">
                        {detailedRegs.map((reg) => (
                          <div
                            key={reg.id}
                            className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs"
                          >
                            <div className="space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-[10px] font-bold text-aws-orange">
                                  {reg.id}
                                </span>
                                <span className="font-semibold text-white">{reg.fullName}</span>
                                <span className="rounded bg-aws-blue/15 px-1.5 py-0.5 font-mono text-[10px] text-aws-blue">
                                  {reg.experienceLevel}
                                </span>
                              </div>
                              <p className="font-mono text-[11px] text-slate-300">
                                {reg.email} • {reg.phone}
                                {reg.rollNumber ? ` • Roll: ${reg.rollNumber}` : ""}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {reg.department} • {reg.year} •{" "}
                                {new Date(reg.createdAt).toLocaleString()}
                              </p>
                              {reg.notes && (
                                <p className="mt-1 italic text-[11px] text-slate-300">
                                  &ldquo;{reg.notes}&rdquo;
                                </p>
                              )}
                            </div>
                            {canEditCore && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await api.deleteAdminRegistration(reg.id, false);
                                  await syncAll("Student registration cancelled by admin.");
                                }}
                                title="Cancel this student's registration"
                                aria-label={`Cancel registration ${reg.id}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-500/35 bg-red-500/10 px-2.5 py-1.5 font-mono text-[11px] text-red-300 hover:bg-red-500/20"
                              >
                                <X className="h-3.5 w-3.5" />
                                Cancel
                              </button>
                            )}
                          </div>
                        ))}
                        {legacyUsers.map((u) => (
                          <div
                            key={`${evt.id}-legacy-${u.id}`}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs"
                          >
                            <span className="font-semibold text-white">{u.name}</span>
                            <span className="font-mono text-[11px] text-aws-orange">{u.email}</span>
                            <span className="font-mono text-[11px] text-slate-400">
                              {u.department} • {u.year}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-slate-500">
                        No active registrations for this event.
                      </p>
                    )}

                    {/* Cancelled Registrations Log (by Student or Admin) */}
                    {cancelledRegs.length > 0 && (
                      <div className="mt-3 border-t border-white/10 pt-2.5">
                        <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                          Cancelled Registrations ({cancelledRegs.length})
                        </p>
                        <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto pr-1">
                          {cancelledRegs.map((reg) => {
                            const byAdmin = reg.cancelledBy === "admin";
                            return (
                              <div
                                key={`cancelled-${reg.id}`}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-navy-900/70 px-3 py-2 text-xs"
                              >
                                <div className="space-y-0.5">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-[10px] text-slate-400">
                                      {reg.id}
                                    </span>
                                    <span className="font-semibold text-slate-200 line-through decoration-slate-500">
                                      {reg.fullName}
                                    </span>
                                    <span
                                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                                        byAdmin
                                          ? "bg-red-500/20 text-red-300"
                                          : "bg-amber-500/20 text-amber-300"
                                      }`}
                                    >
                                      {byAdmin ? "Cancelled by Admin" : "Cancelled by Student"}
                                    </span>
                                  </div>
                                  <p className="font-mono text-[11px] text-slate-400">
                                    {reg.email} • {reg.department} • {reg.year}
                                    {reg.cancelledAt
                                      ? ` • ${new Date(reg.cancelledAt).toLocaleString()}`
                                      : ""}
                                  </p>
                                </div>
                                {canEditCore && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await api.deleteAdminRegistration(reg.id, true);
                                      await syncAll("Cancelled registration log dismissed.");
                                    }}
                                    title="Dismiss log entry"
                                    aria-label={`Dismiss cancelled log ${reg.id}`}
                                    className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:border-red-400 hover:text-red-300"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================
         TAB 3: Announcements CRUD
         ========================================================= */}
      {tab === "announcements" && (
        <div className="grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (editingAnnId) {
                await api.updateAnnouncement(editingAnnId, annForm);
                await syncAll("Announcement updated.");
              } else {
                await api.createAnnouncement(annForm);
                await syncAll("Announcement published.");
              }
              setEditingAnnId(null);
              setAnnForm({ title: "", category: "General", pinned: false, date: "", summary: "", body: "" });
            }}
            className="glass-card space-y-3 p-6 lg:col-span-5"
          >
            <h2 className="font-display text-xl font-bold text-white">
              {editingAnnId ? "Edit Announcement" : "Publish Announcement"}
            </h2>
            <div>
              <label className="label-universe">Title</label>
              <input
                required
                type="text"
                value={annForm.title}
                onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                className="input-universe"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="label-universe">Category</label>
                <select
                  value={annForm.category}
                  onChange={(e) =>
                    setAnnForm({
                      ...annForm,
                      category: e.target.value as AnnouncementItem["category"],
                    })
                  }
                  className="input-universe"
                >
                  <option value="General">General</option>
                  <option value="Workshop">Workshop</option>
                  <option value="Study Jam">Study Jam</option>
                  <option value="Hackathon">Hackathon</option>
                  <option value="Recruitment">Recruitment</option>
                </select>
              </div>
              <div>
                <label className="label-universe">Date Label</label>
                <input
                  required
                  type="text"
                  value={annForm.date}
                  onChange={(e) => setAnnForm({ ...annForm, date: e.target.value })}
                  className="input-universe"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-200">
              <input
                type="checkbox"
                checked={annForm.pinned}
                onChange={(e) => setAnnForm({ ...annForm, pinned: e.target.checked })}
              />
              Pin announcement to Homepage &amp; top of list
            </label>
            <div>
              <label className="label-universe">Summary</label>
              <textarea
                required
                rows={2}
                value={annForm.summary}
                onChange={(e) => setAnnForm({ ...annForm, summary: e.target.value })}
                className="input-universe"
              />
            </div>
            <div>
              <label className="label-universe">Full Details</label>
              <textarea
                required
                rows={3}
                value={annForm.body}
                onChange={(e) => setAnnForm({ ...annForm, body: e.target.value })}
                className="input-universe"
              />
            </div>
            <button type="submit" className="btn-aws-primary w-full">
              {editingAnnId ? "Update Announcement" : "Publish Announcement"}
            </button>
          </form>

          <div className="space-y-4 lg:col-span-7">
            {overview.announcements.map((ann) => (
              <div key={ann.id} className="glass-card flex items-start justify-between gap-4 p-5">
                <div>
                  <span className="font-mono text-xs text-aws-blue">
                    {ann.pinned ? "PINNED • " : ""}
                    {ann.category} • {ann.date}
                  </span>
                  <h3 className="mt-1 font-display text-lg font-bold text-white">{ann.title}</h3>
                  <p className="mt-1 text-xs text-slate-300">{ann.summary}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAnnId(ann.id);
                      const { id: _id, ...rest } = ann;
                      setAnnForm(rest);
                    }}
                    className="rounded-lg border border-white/15 p-2 text-slate-300 hover:border-aws-blue"
                    aria-label={`Edit ${ann.title}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  {canEditCore && (
                    <button
                      type="button"
                      onClick={async () => {
                        await api.deleteAnnouncement(ann.id);
                        await syncAll("Announcement deleted.");
                      }}
                      className="rounded-lg border border-red-500/30 p-2 text-red-400 hover:bg-red-500/15"
                      aria-label={`Delete ${ann.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================
         TAB 4: Speakers CRUD
         ========================================================= */}
      {tab === "speakers" && (
        <div className="grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const payload = {
                ...spkForm,
                expertise: spkExpertiseText
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
              };
              if (editingSpkId) {
                await api.updateSpeaker(editingSpkId, payload);
                await syncAll("Speaker updated.");
              } else {
                await api.createSpeaker(payload);
                await syncAll("Speaker added.");
              }
              setEditingSpkId(null);
              setSpkForm({
                name: "",
                role: "",
                organization: "",
                bio: "",
                expertise: [],
                sessionTitle: "",
                sessionDetails: "",
                imageUrl: "/assets/hero-cloud.jpg",
                socials: { linkedin: "", github: "", twitter: "", website: "" },
              });
              setSpkExpertiseText("");
            }}
            className="glass-card space-y-3 p-6 lg:col-span-5"
          >
            <h2 className="font-display text-xl font-bold text-white">
              {editingSpkId ? "Edit Speaker" : "Add Speaker"}
            </h2>
            <input
              required
              placeholder="Speaker Name"
              value={spkForm.name}
              onChange={(e) => setSpkForm({ ...spkForm, name: e.target.value })}
              className="input-universe"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Role / Title"
                value={spkForm.role}
                onChange={(e) => setSpkForm({ ...spkForm, role: e.target.value })}
                className="input-universe"
              />
              <input
                required
                placeholder="Organization"
                value={spkForm.organization}
                onChange={(e) => setSpkForm({ ...spkForm, organization: e.target.value })}
                className="input-universe"
              />
            </div>
            <input
              placeholder="Expertise (comma-separated: Lambda, Bedrock, EKS)"
              value={spkExpertiseText}
              onChange={(e) => setSpkExpertiseText(e.target.value)}
              className="input-universe"
            />
            <input
              required
              placeholder="Session Title"
              value={spkForm.sessionTitle}
              onChange={(e) => setSpkForm({ ...spkForm, sessionTitle: e.target.value })}
              className="input-universe"
            />
            <textarea
              rows={2}
              placeholder="Session Details"
              value={spkForm.sessionDetails}
              onChange={(e) => setSpkForm({ ...spkForm, sessionDetails: e.target.value })}
              className="input-universe"
            />
            <textarea
              rows={2}
              placeholder="Speaker Bio"
              value={spkForm.bio}
              onChange={(e) => setSpkForm({ ...spkForm, bio: e.target.value })}
              className="input-universe"
            />
            <input
              placeholder="Profile Image URL"
              value={spkForm.imageUrl}
              onChange={(e) => setSpkForm({ ...spkForm, imageUrl: e.target.value })}
              className="input-universe"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                placeholder="LinkedIn URL"
                value={spkForm.socials.linkedin || ""}
                onChange={(e) =>
                  setSpkForm({ ...spkForm, socials: { ...spkForm.socials, linkedin: e.target.value } })
                }
                className="input-universe"
              />
              <input
                placeholder="GitHub URL"
                value={spkForm.socials.github || ""}
                onChange={(e) =>
                  setSpkForm({ ...spkForm, socials: { ...spkForm.socials, github: e.target.value } })
                }
                className="input-universe"
              />
            </div>
            <button type="submit" disabled={!canEditCore} className="btn-aws-primary w-full">
              {editingSpkId ? "Update Speaker" : "Add Speaker"}
            </button>
          </form>

          <div className="space-y-4 lg:col-span-7">
            {overview.speakers.map((spk) => (
              <div key={spk.id} className="glass-card flex items-start justify-between gap-4 p-5">
                <div>
                  <span className="font-mono text-xs text-aws-orange">
                    {spk.role} • {spk.organization}
                  </span>
                  <h3 className="mt-1 font-display text-lg font-bold text-white">{spk.name}</h3>
                  <p className="mt-1 text-xs text-slate-300">Session: {spk.sessionTitle}</p>
                </div>
                {canEditCore && (
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSpkId(spk.id);
                        const { id: _id, ...rest } = spk;
                        setSpkForm(rest);
                        setSpkExpertiseText(spk.expertise.join(", "));
                      }}
                      className="rounded-lg border border-white/15 p-2 text-slate-300 hover:border-aws-blue"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.deleteSpeaker(spk.id);
                        await syncAll("Speaker deleted.");
                      }}
                      className="rounded-lg border border-red-500/30 p-2 text-red-400 hover:bg-red-500/15"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================
         TAB 5: Team (Faculty, Members, Community)
         ========================================================= */}
      {tab === "team" && (
        <div className="grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (editingTeamId) {
                await api.updateTeamMember(editingTeamId, teamForm);
                await syncAll("Team profile updated.");
              } else {
                await api.createTeamMember(teamForm);
                await syncAll("Team profile added.");
              }
              setEditingTeamId(null);
              setTeamForm({
                section: "member",
                name: "",
                role: "",
                department: "",
                yearOrDesignation: "",
                bio: "",
                imageUrl: "",
                socials: { linkedin: "", github: "", email: "" },
              });
            }}
            className="glass-card space-y-3 p-6 lg:col-span-5"
          >
            <h2 className="font-display text-xl font-bold text-white">
              {editingTeamId ? "Edit Profile" : "Add Faculty / Member / Community"}
            </h2>
            <select
              value={teamForm.section}
              onChange={(e) =>
                setTeamForm({ ...teamForm, section: e.target.value as TeamSection })
              }
              className="input-universe"
            >
              <option value="faculty">Faculty Mentor</option>
              <option value="member">Core Member</option>
              <option value="community">Community Builder</option>
            </select>
            <input
              required
              placeholder="Full Name"
              value={teamForm.name}
              onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
              className="input-universe"
            />
            <input
              required
              placeholder="Role (e.g. Cloud Captain, Faculty Advisor)"
              value={teamForm.role}
              onChange={(e) => setTeamForm({ ...teamForm, role: e.target.value })}
              className="input-universe"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Department"
                value={teamForm.department}
                onChange={(e) => setTeamForm({ ...teamForm, department: e.target.value })}
                className="input-universe"
              />
              <input
                required
                placeholder="Year / Designation"
                value={teamForm.yearOrDesignation}
                onChange={(e) => setTeamForm({ ...teamForm, yearOrDesignation: e.target.value })}
                className="input-universe"
              />
            </div>
            <div>
              <label className="label-universe">Profile Image (Upload or Paste URL)</label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  placeholder="/uploads/... or https://..."
                  value={teamForm.imageUrl}
                  onChange={(e) => setTeamForm({ ...teamForm, imageUrl: e.target.value })}
                  className="input-universe min-w-0 flex-1"
                />
                <label className="btn-aws-secondary cursor-pointer px-3 py-2 text-xs">
                  <Upload className="h-3.5 w-3.5 text-aws-orange" />
                  {uploadingMedia ? "Uploading..." : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingMedia}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      await uploadAssetImage(
                        file,
                        (url) => setTeamForm((prev) => ({ ...prev, imageUrl: url })),
                        "Profile image uploaded and attached!"
                      );
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              {teamForm.imageUrl && (
                <div className="mt-2 h-20 w-20 overflow-hidden rounded-full border border-white/10 bg-navy-950">
                  <ClickableImage
                    src={teamForm.imageUrl}
                    fallbackSrc="/assets/placeholders/avatar-member.jpg"
                    alt="Profile preview"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
            </div>
            <textarea
              rows={3}
              placeholder="Short Bio"
              value={teamForm.bio}
              onChange={(e) => setTeamForm({ ...teamForm, bio: e.target.value })}
              className="input-universe"
            />
            <div className="flex gap-2">
              <button type="submit" disabled={!canEditCore} className="btn-aws-primary flex-1">
                {editingTeamId ? "Update Profile" : "Save Profile"}
              </button>
              {editingTeamId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingTeamId(null);
                    setTeamForm({
                      section: "member",
                      name: "",
                      role: "",
                      department: "",
                      yearOrDesignation: "",
                      bio: "",
                      imageUrl: "",
                      socials: { linkedin: "", github: "", email: "" },
                    });
                  }}
                  className="btn-aws-secondary"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap gap-2">
              {(["all", "faculty", "member", "community"] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setTeamFilter(sec)}
                  className={`rounded-lg px-3 py-1.5 font-mono text-xs capitalize ${
                    teamFilter === sec
                      ? "bg-aws-blue text-navy-950 font-bold"
                      : "border border-white/15 bg-white/5 text-slate-300"
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>

            {overview.team
              .filter((m) => teamFilter === "all" || m.section === teamFilter)
              .map((m) => (
                <div key={m.id} className="glass-card flex items-start justify-between gap-4 p-5">
                  <div className="flex items-start gap-3.5">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-white/15 bg-navy-950">
                      <ClickableImage
                        src={m.imageUrl}
                        fallbackSrc="/assets/placeholders/avatar-member.jpg"
                        alt={m.name}
                        caption={`${m.name} — ${m.role}`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div>
                      <span className="font-mono text-xs uppercase text-aws-purple">
                        {m.section} • {m.role}
                      </span>
                      <h3 className="mt-1 font-display text-lg font-bold text-white">{m.name}</h3>
                      <p className="text-xs text-slate-400">
                        {m.department} • {m.yearOrDesignation}
                      </p>
                    </div>
                  </div>
                  {canEditCore && (
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTeamId(m.id);
                          const { id: _id, ...rest } = m;
                          setTeamForm(rest);
                        }}
                        className="rounded-lg border border-white/15 p-2 text-slate-300 hover:border-aws-blue"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteTeamMember(m.id);
                          await syncAll("Team profile deleted.");
                        }}
                        className="rounded-lg border border-red-500/30 p-2 text-red-400 hover:bg-red-500/15"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}

      {/* =========================================================
         TAB 6: Collaborators CRUD
         ========================================================= */}
      {tab === "collaborators" && (
        <div className="grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (editingCollabId) {
                await api.updateCollaborator(editingCollabId, collabForm);
                await syncAll("Collaborator updated.");
              } else {
                await api.createCollaborator(collabForm);
                await syncAll("Collaborator added.");
              }
              setEditingCollabId(null);
              setCollabForm({
                name: "",
                tier: "Industry Partner",
                description: "",
                websiteUrl: "",
                logoUrl: "",
              });
            }}
            className="glass-card space-y-3 p-6 lg:col-span-5"
          >
            <h2 className="font-display text-xl font-bold text-white">
              {editingCollabId ? "Edit Collaborator" : "Add Collaborator"}
            </h2>
            <input
              required
              placeholder="Partner / Sponsor Name"
              value={collabForm.name}
              onChange={(e) => setCollabForm({ ...collabForm, name: e.target.value })}
              className="input-universe"
            />
            <select
              value={collabForm.tier}
              onChange={(e) =>
                setCollabForm({
                  ...collabForm,
                  tier: e.target.value as CollaboratorItem["tier"],
                })
              }
              className="input-universe"
            >
              <option value="Industry Partner">Industry Partner</option>
              <option value="Sponsor">Sponsor</option>
              <option value="Mentor">Mentor</option>
              <option value="Community Partner">Community Partner</option>
            </select>
            <input
              placeholder="Website URL (optional)"
              value={collabForm.websiteUrl}
              onChange={(e) => setCollabForm({ ...collabForm, websiteUrl: e.target.value })}
              className="input-universe"
            />
            <div>
              <label className="label-universe">Partner Logo (Upload or Paste URL)</label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  placeholder="/uploads/... or https://..."
                  value={collabForm.logoUrl}
                  onChange={(e) => setCollabForm({ ...collabForm, logoUrl: e.target.value })}
                  className="input-universe min-w-0 flex-1"
                />
                <label className="btn-aws-secondary cursor-pointer px-3 py-2 text-xs">
                  <Upload className="h-3.5 w-3.5 text-aws-orange" />
                  {uploadingMedia ? "Uploading..." : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingMedia}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      await uploadAssetImage(
                        file,
                        (url) => setCollabForm((prev) => ({ ...prev, logoUrl: url })),
                        "Collaborator logo uploaded and attached!"
                      );
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              {collabForm.logoUrl && (
                <div className="mt-2 h-20 w-20 overflow-hidden rounded-full border border-white/10 bg-navy-950">
                  <ClickableImage
                    src={collabForm.logoUrl}
                    fallbackSrc="/assets/placeholders/partner-emblem.jpg"
                    alt="Collaborator logo preview"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
            </div>
            <textarea
              required
              rows={3}
              placeholder="Collaboration description"
              value={collabForm.description}
              onChange={(e) => setCollabForm({ ...collabForm, description: e.target.value })}
              className="input-universe"
            />
            <div className="flex gap-2">
              <button type="submit" disabled={!canEditCore} className="btn-aws-primary flex-1">
                {editingCollabId ? "Update Collaborator" : "Save Collaborator"}
              </button>
              {editingCollabId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCollabId(null);
                    setCollabForm({
                      name: "",
                      tier: "Industry Partner",
                      description: "",
                      websiteUrl: "",
                      logoUrl: "",
                    });
                  }}
                  className="btn-aws-secondary"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="space-y-4 lg:col-span-7">
            {overview.collaborators.map((col) => (
              <div key={col.id} className="glass-card flex items-start justify-between gap-4 p-5">
                <div className="flex items-start gap-3.5">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-white/15 bg-navy-950">
                    <ClickableImage
                      src={col.logoUrl}
                      fallbackSrc="/assets/placeholders/partner-emblem.jpg"
                      alt={col.name}
                      caption={`${col.name} (${col.tier})`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div>
                    <span className="font-mono text-xs text-aws-purple">{col.tier}</span>
                    <h3 className="mt-1 font-display text-lg font-bold text-white">{col.name}</h3>
                    <p className="mt-1 text-xs text-slate-300">{col.description}</p>
                  </div>
                </div>
                {canEditCore && (
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCollabId(col.id);
                        const { id: _id, ...rest } = col;
                        setCollabForm(rest);
                      }}
                      className="rounded-lg border border-white/15 p-2 text-slate-300 hover:border-aws-blue"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.deleteCollaborator(col.id);
                        await syncAll("Collaborator deleted.");
                      }}
                      className="rounded-lg border border-red-500/30 p-2 text-red-400 hover:bg-red-500/15"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================
         TAB 7: Collaborator Inquiries Moderation
         ========================================================= */}
      {tab === "inquiries" && (
        <div className="space-y-4">
          {overview.collaboratorInquiries.length === 0 ? (
            <div className="glass-card p-8 text-center text-sm text-slate-400">
              No collaborator inquiries submitted yet.
            </div>
          ) : (
            overview.collaboratorInquiries.map((inq) => (
              <div key={inq.id} className="glass-card flex flex-wrap items-start justify-between gap-4 p-5">
                <div className="max-w-2xl">
                  <span className="font-mono text-xs text-aws-orange">
                    {inq.type} • {inq.status.toUpperCase()} • {new Date(inq.createdAt).toLocaleString()}
                  </span>
                  <h3 className="mt-1 font-display text-lg font-bold text-white">
                    {inq.organization} — {inq.contactName}
                  </h3>
                  <p className="font-mono text-xs text-aws-blue">{inq.email}</p>
                  <p className="mt-2 text-sm text-slate-300">{inq.message}</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={inq.status}
                    onChange={async (e) => {
                      await api.updateInquiryStatus(
                        inq.id,
                        e.target.value as "new" | "reviewed" | "approved"
                      );
                      await syncAll("Inquiry status updated.");
                    }}
                    className="input-universe py-1.5 text-xs"
                  >
                    <option value="new">new</option>
                    <option value="reviewed">reviewed</option>
                    <option value="approved">approved</option>
                  </select>
                  {canEditCore && (
                    <button
                      type="button"
                      onClick={async () => {
                        await api.deleteInquiry(inq.id);
                        await syncAll("Inquiry deleted.");
                      }}
                      className="rounded-lg border border-red-500/30 p-2 text-red-400 hover:bg-red-500/15"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* =========================================================
         TAB 8: Contact Messages Inbox
         ========================================================= */}
      {tab === "contacts" && (
        <div className="space-y-4">
          {overview.contactMessages.length === 0 ? (
            <div className="glass-card p-8 text-center text-sm text-slate-400">
              No contact messages received yet.
            </div>
          ) : (
            overview.contactMessages.map((msg) => (
              <div key={msg.id} className="glass-card flex flex-wrap items-start justify-between gap-4 p-5">
                <div className="max-w-2xl">
                  <span className="font-mono text-xs text-aws-blue">
                    {msg.status.toUpperCase()} • {new Date(msg.createdAt).toLocaleString()}
                  </span>
                  <h3 className="mt-1 font-display text-lg font-bold text-white">{msg.subject}</h3>
                  <p className="font-mono text-xs text-slate-400">
                    From {msg.name} ({msg.email})
                  </p>
                  <p className="mt-2 text-sm text-slate-300">{msg.message}</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={msg.status}
                    onChange={async (e) => {
                      await api.updateContactStatus(
                        msg.id,
                        e.target.value as "new" | "resolved"
                      );
                      await syncAll("Message status updated.");
                    }}
                    className="input-universe py-1.5 text-xs"
                  >
                    <option value="new">new</option>
                    <option value="resolved">resolved</option>
                  </select>
                  {canEditCore && (
                    <button
                      type="button"
                      onClick={async () => {
                        await api.deleteContact(msg.id);
                        await syncAll("Message deleted.");
                      }}
                      className="rounded-lg border border-red-500/30 p-2 text-red-400 hover:bg-red-500/15"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* =========================================================
         TAB 9: Registered Users & Event RSVPs
         ========================================================= */}
      {tab === "users" && (
        <div className="space-y-6">
          <div className="glass-card flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Registered Student Users &amp; Logins
              </h2>
              <p className="text-xs text-slate-400">
                Accounts created via /login. Passwords are scrypt-hashed and never exposed.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by name, email, branch..."
                className="input-universe pl-9 text-xs"
              />
            </div>
          </div>

          {(overview.memberUsers || []).length === 0 ? (
            <div className="glass-card p-8 text-center text-sm text-slate-400">
              No student users have registered yet. Accounts created at /login will appear here.
            </div>
          ) : (
            <div className="space-y-3">
              {(overview.memberUsers || [])
                .filter((u) => {
                  const q = userSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    u.name.toLowerCase().includes(q) ||
                    u.email.toLowerCase().includes(q) ||
                    u.department.toLowerCase().includes(q)
                  );
                })
                .map((u) => {
                  const rsvpTitles = overview.events
                    .filter((e) => u.rsvpEventIds.includes(e.id))
                    .map((e) => e.title);
                  return (
                    <div
                      key={u.id}
                      className="glass-card flex flex-wrap items-start justify-between gap-4 p-5"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-aws-blue/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-aws-blue">
                            {u.department} • {u.year}
                          </span>
                          <span className="font-mono text-xs text-slate-400">
                            Joined {new Date(u.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <h3 className="mt-1.5 font-display text-lg font-bold text-white">
                          {u.name}
                        </h3>
                        <p className="font-mono text-xs text-aws-orange">{u.email}</p>
                        <p className="mt-2 text-xs text-slate-300">
                          <strong>Registered Events ({rsvpTitles.length}):</strong>{" "}
                          {rsvpTitles.length > 0 ? rsvpTitles.join(" • ") : "None yet"}
                        </p>
                      </div>

                      {canEditCore && (
                        <button
                          type="button"
                          onClick={async () => {
                            await api.deleteMemberUser(u.id);
                            await syncAll("User account removed.");
                          }}
                          className="rounded-lg border border-red-500/30 p-2 text-red-400 hover:bg-red-500/15"
                          aria-label={`Delete user ${u.email}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
