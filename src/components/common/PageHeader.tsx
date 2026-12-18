interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
}

export function PageHeader({ eyebrow, title, description }: PageHeaderProps) {
  return (
    <section className="relative border-b border-white/10 bg-navy-950/45 pb-10 pt-14 backdrop-blur-sm sm:pb-12 sm:pt-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/3 h-64 w-96 rounded-full bg-aws-blue/10 blur-3xl"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-aws-blue/35 bg-aws-blue/10 px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-widest text-aws-blue">
            {eyebrow}
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
            {title}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
            {description}
          </p>
        </div>
      </div>
    </section>
  );
}
