import { useState } from "react";
import { Github, GraduationCap, Linkedin, Mail, Users } from "lucide-react";
import { ClickableImage } from "../components/common/ClickableImage";
import { PageHeader } from "../components/common/PageHeader";
import { EmptyState, ErrorState, LoadingState, useSeoTitle } from "../components/common/StateViews";
import { useUniverse } from "../context/UniverseContext";
import type { TeamMemberItem, TeamSection } from "../types/universe";

const SECTIONS: Array<{ key: TeamSection; title: string; subtitle: string; badgeColor: string }> = [
  {
    key: "faculty",
    title: "Faculty Mentors",
    subtitle: "Academic guidance and laboratory support at Ramdeobaba University, Nagpur.",
    badgeColor: "text-aws-orange bg-aws-orange/15",
  },
  {
    key: "member",
    title: "Core Members",
    subtitle: "Student leads organizing labs, architecture tracks, events, and community operations.",
    badgeColor: "text-aws-blue bg-aws-blue/15",
  },
  {
    key: "community",
    title: "Community Builders",
    subtitle: "Active volunteers, study jam contributors, and student builders across RBU branches.",
    badgeColor: "text-aws-purple bg-aws-purple/15",
  },
];

function TeamCard({ member, badgeClass }: { member: TeamMemberItem; badgeClass: string }) {
  return (
    <article className="glass-card-hover flex flex-col p-6">
      <div className="flex items-start gap-4">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border border-white/15 bg-navy-850">
          <ClickableImage
            src={member.imageUrl}
            fallbackSrc="/assets/placeholders/avatar-member.jpg"
            alt={member.name}
            caption={`${member.name} — ${member.role}`}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="min-w-0">
          <span className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${badgeClass}`}>
            {member.role}
          </span>
          <h3 className="mt-1.5 font-display text-lg font-bold text-white">{member.name}</h3>
          <p className="text-xs text-slate-300">{member.department}</p>
          <p className="font-mono text-[11px] text-slate-400">{member.yearOrDesignation}</p>
        </div>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-slate-300">{member.bio}</p>

      <div className="mt-auto flex gap-3 pt-4 text-slate-400">
        {member.socials.linkedin && (
          <a href={member.socials.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="hover:text-aws-blue">
            <Linkedin className="h-4 w-4" />
          </a>
        )}
        {member.socials.github && (
          <a href={member.socials.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="hover:text-white">
            <Github className="h-4 w-4" />
          </a>
        )}
        {member.socials.email && (
          <a href={`mailto:${member.socials.email}`} aria-label="Email" className="hover:text-aws-orange">
            <Mail className="h-4 w-4" />
          </a>
        )}
      </div>
    </article>
  );
}

export function TeamPage() {
  useSeoTitle("Team", "Faculty mentors, core members, and community builders of the AWS Student Builder Group at Ramdeobaba University, Nagpur.");
  const { data, loading, error, refreshUniverse } = useUniverse();
  const [activeTab, setActiveTab] = useState<"all" | TeamSection>("all");

  if (loading && !data) return <div className="mx-auto max-w-7xl px-4 py-12"><LoadingState /></div>;
  if (error && !data) return <div className="mx-auto max-w-7xl px-4 py-12"><ErrorState message={error} onRetry={refreshUniverse} /></div>;
  if (!data) return null;

  const visibleSections =
    activeTab === "all" ? SECTIONS : SECTIONS.filter((s) => s.key === activeTab);

  return (
    <div>
      <PageHeader
        eyebrow="Leadership & Peers"
        title="Faculty, Members & Community"
        description="Structured into Faculty Mentors, Core Members, and Community Builders. Placeholder entries can be updated with verified profiles in /admin."
      />

      <section className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-wrap gap-2" role="tablist" aria-label="Filter team sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "all"}
            onClick={() => setActiveTab("all")}
            className={`rounded-xl px-4 py-2 font-display text-sm font-semibold transition ${
              activeTab === "all"
                ? "bg-aws-orange text-navy-950"
                : "border border-white/15 bg-white/5 text-slate-300 hover:border-aws-blue"
            }`}
          >
            All Sections
          </button>
          {SECTIONS.map((s) => (
            <button
              key={s.key}
              type="button"
              role="tab"
              aria-selected={activeTab === s.key}
              onClick={() => setActiveTab(s.key)}
              className={`rounded-xl px-4 py-2 font-display text-sm font-semibold transition ${
                activeTab === s.key
                  ? "bg-aws-orange text-navy-950"
                  : "border border-white/15 bg-white/5 text-slate-300 hover:border-aws-blue"
              }`}
            >
              {s.title}
            </button>
          ))}
        </div>

        <div className="space-y-14">
          {visibleSections.map((sec) => {
            const members = data.team.filter((m) => m.section === sec.key);
            return (
              <div key={sec.key}>
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 text-aws-blue">
                    {sec.key === "faculty" ? (
                      <GraduationCap className="h-5 w-5 text-aws-orange" />
                    ) : (
                      <Users className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-bold text-white">{sec.title}</h2>
                    <p className="text-sm text-slate-400">{sec.subtitle}</p>
                  </div>
                </div>

                {members.length === 0 ? (
                  <EmptyState
                    title={`No ${sec.title} Profiles Yet`}
                    description={`Authorized admins can add ${sec.title.toLowerCase()} profiles from /admin.`}
                  />
                ) : (
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {members.map((m) => (
                      <TeamCard key={m.id} member={m} badgeClass={sec.badgeColor} />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
