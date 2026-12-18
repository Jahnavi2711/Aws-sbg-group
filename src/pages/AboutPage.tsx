import { CheckCircle2, Compass, Eye, MapPin, Target } from "lucide-react";
import { PageHeader } from "../components/common/PageHeader";
import { ErrorState, LoadingState, useSeoTitle } from "../components/common/StateViews";
import { useUniverse } from "../context/UniverseContext";

export function AboutPage() {
  useSeoTitle("About", "Mission, vision, and objectives of the AWS Student Builder Group at Ramdeobaba University, Nagpur.");
  const { data, loading, error, refreshUniverse } = useUniverse();

  if (loading && !data) return <div className="mx-auto max-w-7xl px-4 py-12"><LoadingState /></div>;
  if (error && !data) return <div className="mx-auto max-w-7xl px-4 py-12"><ErrorState message={error} onRetry={refreshUniverse} /></div>;
  if (!data) return null;

  const { about } = data;

  return (
    <div>
      <PageHeader
        eyebrow="About the Chapter"
        title="AWS Student Builder Group — RBU Nagpur"
        description={about.campusContext}
      />

      <section className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          <article className="glass-card border-aws-orange/30 p-7">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-aws-orange/15 text-aws-orange">
              <Compass className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-bold text-white">Our Mission</h2>
            <p className="mt-3 leading-relaxed text-slate-300">{about.mission}</p>
          </article>

          <article className="glass-card border-aws-blue/30 p-7">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-aws-blue/15 text-aws-blue">
              <Eye className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-bold text-white">Our Vision</h2>
            <p className="mt-3 leading-relaxed text-slate-300">{about.vision}</p>
          </article>
        </div>

        <div className="glass-card mt-8 p-7 sm:p-9">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-aws-purple/15 text-aws-purple">
              <Target className="h-5 w-5" />
            </div>
            <h2 className="font-display text-2xl font-bold text-white">Core Objectives</h2>
          </div>

          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {about.objectives.map((obj, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-aws-emerald" />
                <span className="text-sm leading-relaxed text-slate-200">{obj}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex items-center gap-2 rounded-xl border border-white/10 bg-navy-950/60 px-4 py-3 text-xs text-slate-300">
            <MapPin className="h-4 w-4 shrink-0 text-aws-orange" />
            <span>Campus Hub: Ramdeobaba University, Katol Road, Nagpur – 440013, Maharashtra</span>
          </div>
        </div>
      </section>
    </div>
  );
}
