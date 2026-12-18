import { useState } from "react";
import { Megaphone, Pin } from "lucide-react";
import { PageHeader } from "../components/common/PageHeader";
import { EmptyState, ErrorState, LoadingState, useSeoTitle } from "../components/common/StateViews";
import { useUniverse } from "../context/UniverseContext";

const CATEGORIES = ["All", "Workshop", "Study Jam", "Hackathon", "Recruitment", "General"] as const;

export function AnnouncementsPage() {
  useSeoTitle("Announcements", "Official notices, study jam updates, and pinned campus announcements from AWS Student Builder Group, RBU Nagpur.");
  const { data, loading, error, refreshUniverse } = useUniverse();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");

  if (loading && !data) return <div className="mx-auto max-w-7xl px-4 py-12"><LoadingState /></div>;
  if (error && !data) return <div className="mx-auto max-w-7xl px-4 py-12"><ErrorState message={error} onRetry={refreshUniverse} /></div>;
  if (!data) return null;

  const sorted = [...data.announcements]
    .filter((a) => category === "All" || a.category === category)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  return (
    <div>
      <PageHeader
        eyebrow="Chapter Bulletins"
        title="Announcements & Community Updates"
        description="Categorized notices, pinned bulletins, and cohort dates managed directly through the Admin CMS."
      />

      <section className="mx-auto max-w-5xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-4 py-1.5 font-display text-xs font-semibold transition ${
                category === cat
                  ? "bg-aws-orange text-navy-950"
                  : "border border-white/15 bg-white/5 text-slate-300 hover:border-aws-blue"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {sorted.length === 0 ? (
          <EmptyState
            title="No Announcements in This Category"
            description="Select All or check back soon for upcoming updates."
          />
        ) : (
          <div className="space-y-5">
            {sorted.map((ann) => (
              <article
                key={ann.id}
                className={`glass-card p-6 sm:p-7 ${
                  ann.pinned ? "border-aws-orange/45 shadow-glow-orange" : ""
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {ann.pinned && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-aws-orange/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-aws-orange">
                        <Pin className="h-3 w-3" />
                        Pinned
                      </span>
                    )}
                    <span className="rounded-full bg-aws-blue/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-aws-blue">
                      {ann.category}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-slate-400">{ann.date}</span>
                </div>

                <h2 className="mt-3 flex items-center gap-2 font-display text-xl font-bold text-white">
                  <Megaphone className="h-5 w-5 shrink-0 text-aws-purple" />
                  {ann.title}
                </h2>
                <p className="mt-2 font-medium text-slate-200">{ann.summary}</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{ann.body}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
