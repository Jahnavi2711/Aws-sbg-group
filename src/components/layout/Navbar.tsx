import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, ShieldCheck, UserCircle2, X } from "lucide-react";
import { useUniverse } from "../../context/UniverseContext";

const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/events", label: "Events" },
  { to: "/announcements", label: "Announcements" },
  { to: "/speakers", label: "Speakers" },
  { to: "/team", label: "Team" },
  { to: "/collaborators", label: "Collaborators" },
  { to: "/contact", label: "Contact" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, memberUser } = useUniverse();

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-navy-950/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={() => setOpen(false)}
          className="flex min-w-0 items-center gap-2.5 sm:gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-aws-blue"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-aws-orange/35 bg-aws-orange/10 sm:h-10 sm:w-10">
            <svg viewBox="0 0 40 40" className="h-6 w-6 sm:h-7 sm:w-7" fill="none" aria-hidden="true">
              <path
                d="M12.5 23.5C9.46 23.5 7 21.1 7 18.14C7 15.38 9.13 13.11 11.86 12.87C12.92 9.75 15.88 7.5 19.38 7.5C23.58 7.5 27.04 10.65 27.44 14.72C29.97 15.17 31.88 17.34 31.88 19.95C31.88 22.87 29.46 25.25 26.47 25.25H12.5V23.5Z"
                fill="#FF9900"
              />
              <path
                d="M10.5 29.2C16.2 32.6 23.8 32.6 29.5 29.2"
                stroke="#00D4FF"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-display text-xs font-bold tracking-tight text-white sm:text-base">
              AWS Student Builder Group
            </span>
            <span className="block truncate font-mono text-[10px] text-slate-400 sm:text-[11px]">
              Ramdeobaba University • Nagpur
            </span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Main navigation" className="hidden items-center gap-0.5 xl:flex">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-aws-blue/15 text-aws-blue"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/login"
            className="hidden items-center gap-1.5 rounded-xl border border-aws-blue/35 bg-aws-blue/10 px-3 py-2 font-mono text-xs font-semibold text-sky-200 transition hover:border-aws-blue hover:bg-aws-blue/20 sm:inline-flex"
          >
            <UserCircle2 className="h-4 w-4 text-aws-blue" />
            {memberUser ? memberUser.name.split(" ")[0] : "Login"}
          </Link>

          <Link
            to="/admin"
            className="hidden items-center gap-1.5 rounded-xl border border-aws-purple/40 bg-aws-purple/15 px-3 py-2 font-mono text-xs font-semibold text-purple-200 transition hover:border-aws-purple hover:bg-aws-purple/25 sm:inline-flex"
          >
            <ShieldCheck className="h-4 w-4 text-aws-purple" />
            {user ? `Admin` : "Admin"}
          </Link>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Toggle navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 xl:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {open && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-white/10 bg-navy-950/95 px-4 py-4 backdrop-blur-xl xl:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    isActive ? "bg-aws-blue/15 text-aws-blue" : "text-slate-300 hover:bg-white/5"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-aws-blue/40 bg-aws-blue/15 px-3 py-2.5 font-mono text-xs font-semibold text-sky-200"
              >
                <UserCircle2 className="h-4 w-4 text-aws-blue" />
                {memberUser ? memberUser.name.split(" ")[0] : "Member Login"}
              </Link>
              <Link
                to="/admin"
                onClick={() => setOpen(false)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-aws-purple/40 bg-aws-purple/15 px-3 py-2.5 font-mono text-xs font-semibold text-purple-200"
              >
                <ShieldCheck className="h-4 w-4 text-aws-purple" />
                {user ? "Admin Console" : "Admin Panel"}
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
