import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-white/10 bg-navy-950/90 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <h3 className="font-display text-lg font-bold text-white">AWS Student Builder Group</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Student-led AWS cloud community at Ramdeobaba University, Nagpur. Architecting,
              learning, and shipping on the cloud together.
            </p>
            <p className="mt-4 inline-flex items-start gap-2 text-xs text-slate-400">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-aws-orange" />
              Ramdeobaba University (RBU), Katol Road, Nagpur – 440013, Maharashtra
            </p>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-200">
              Pages
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li><Link to="/" className="hover:text-aws-orange">Home</Link></li>
              <li><Link to="/about" className="hover:text-aws-orange">About &amp; Mission</Link></li>
              <li><Link to="/events" className="hover:text-aws-orange">Events &amp; Jams</Link></li>
              <li><Link to="/announcements" className="hover:text-aws-orange">Announcements</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-200">
              Community
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li><Link to="/speakers" className="hover:text-aws-blue">Speakers</Link></li>
              <li><Link to="/team" className="hover:text-aws-blue">Faculty &amp; Team</Link></li>
              <li><Link to="/collaborators" className="hover:text-aws-blue">Collaborators &amp; Partners</Link></li>
              <li><Link to="/contact" className="hover:text-aws-blue">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-200">
              Portals &amp; Cloud
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li><Link to="/login" className="hover:text-aws-blue">Member Login / Register</Link></li>
              <li><Link to="/admin" className="hover:text-aws-purple">Protected Admin CMS</Link></li>
              <li>
                <a
                  href="https://aws.amazon.com/free/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-aws-orange"
                >
                  AWS Free Tier
                </a>
              </li>
              <li>
                <a
                  href="https://skillbuilder.aws/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-aws-orange"
                >
                  AWS Skill Builder
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} AWS Student Builder Group • Ramdeobaba University, Nagpur.</p>
          <p>Independent student-led campus community. Not an official Amazon Web Services corporate site.</p>
        </div>
      </div>
    </footer>
  );
}
