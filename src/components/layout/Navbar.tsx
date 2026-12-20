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
          <span className="flex h-10 w-12 shrink-0 items-center justify-center rounded-xl border border-aws-orange/45 bg-[#131921] shadow-inner shadow-aws-orange/10">
            <svg viewBox="0 0 64 40" className="h-7 w-10" fill="none" aria-hidden="true">
              <text
                x="32"
                y="21"
                textAnchor="middle"
                fill="#FFFFFF"
                fontWeight="800"
                fontSize="20"
                fontFamily="Plus Jakarta Sans, Inter, Arial, sans-serif"
                letterSpacing="-0.5"
              >
                aws
              </text>
              <path
                d="M12 26.5C22.5 33.8 40.5 33.8 51.5 26.8"
                stroke="#FF9900"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d="M46.5 24.8L52.8 25.9L50.8 31.8"
                stroke="#FF9900"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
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
