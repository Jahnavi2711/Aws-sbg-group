import { Globe, Github, Linkedin, Twitter } from "lucide-react";
import { ClickableImage } from "../components/common/ClickableImage";
import { PageHeader } from "../components/common/PageHeader";
import { EmptyState, ErrorState, LoadingState, useSeoTitle } from "../components/common/StateViews";
import { useUniverse } from "../context/UniverseContext";

export function SpeakersPage() {
  useSeoTitle("Speakers", "Guest speakers, AWS mentors, session topics, and expertise at Ramdeobaba University, Nagpur.");
  const { data, loading, error, refreshUniverse } = useUniverse();

  if (loading && !data) return <div className="mx-auto max-w-7xl px-4 py-12"><LoadingState /></div>;
  if (error && !data) return <div className="mx-auto max-w-7xl px-4 py-12"><ErrorState message={error} onRetry={refreshUniverse} /></div>;
  if (!data) return null;

  return (
    <div>
      <PageHeader
        eyebrow="Guest Mentors & Talks"
        title="Featured Speakers"
        description="Industry architects, AWS Community Builders, and guest mentors. Profiles below use editable placeholders until confirmed speaker details are published in /admin."
      />

      <section className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        {data.speakers.length === 0 ? (
          <EmptyState
            title="Speaker Lineup Coming Soon"
            description="Admins can publish speaker profiles, session details, and expertise tags from the Admin Console."
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {data.speakers.map((spk) => (
              <article key={spk.id} className="glass-card-hover flex flex-col p-6 sm:p-7">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border border-aws-blue/30 bg-navy-850">
                    <ClickableImage
                      src={spk.imageUrl}
                      fallbackSrc="/assets/placeholders/avatar-member.jpg"
                      alt={spk.name}
                      caption={`${spk.name} — ${spk.role}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div>
                    <h2 className="font-display text-xl font-bold text-white">{spk.name}</h2>
                    <p className="text-sm font-medium text-aws-orange">{spk.role}</p>
                    <p className="font-mono text-xs text-slate-400">{spk.organization}</p>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-slate-300">{spk.bio}</p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {spk.expertise.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-aws-blue/25 bg-aws-blue/10 px-2.5 py-0.5 font-mono text-[11px] text-aws-blue"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="mt-5 rounded-xl border border-white/10 bg-navy-950/65 p-4">
                  <div className="font-mono text-[11px] uppercase tracking-wider text-aws-purple">
                    Session Spotlight
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-white">
                    {spk.sessionTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{spk.sessionDetails}</p>
                </div>

                <div className="mt-4 flex flex-wrap gap-3 pt-1 text-slate-400">
                  {spk.socials.linkedin && (
                    <a href={spk.socials.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="hover:text-aws-blue">
                      <Linkedin className="h-4 w-4" />
                    </a>
                  )}
                  {spk.socials.github && (
                    <a href={spk.socials.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="hover:text-white">
                      <Github className="h-4 w-4" />
                    </a>
                  )}
                  {spk.socials.twitter && (
                    <a href={spk.socials.twitter} target="_blank" rel="noopener noreferrer" aria-label="Twitter" className="hover:text-aws-blue">
                      <Twitter className="h-4 w-4" />
                    </a>
                  )}
                  {spk.socials.website && (
                    <a href={spk.socials.website} target="_blank" rel="noopener noreferrer" aria-label="Website" className="hover:text-aws-orange">
                      <Globe className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
