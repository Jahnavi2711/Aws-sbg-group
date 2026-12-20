import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CalendarCheck2, Lock, LogIn, LogOut, UserCheck, UserPlus } from "lucide-react";
import { PageHeader } from "../components/common/PageHeader";
import { LoadingState, useSeoTitle } from "../components/common/StateViews";
import { useUniverse } from "../context/UniverseContext";
import { api } from "../lib/api";

export function UserLoginPage() {
  useSeoTitle(
    "Member Login",
    "Sign in or register as a student builder with AWS Student Builder Group at Ramdeobaba University, Nagpur."
  );

  const {
    data,
    memberUser,
    myRegistrations,
    memberAuthChecked,
    setMemberUser,
    refreshMemberSession,
    logoutMember,
    cancelEventRegistration,
  } = useUniverse();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const nextPath = searchParams.get("next");

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("CSE");
  const [year, setYear] = useState("2nd Year");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res =
        mode === "register"
          ? await api.registerMember({ name, email, department, year, password })
          : await api.loginMember(email, password);
      setMemberUser(res.user);
      await refreshMemberSession();
      setPassword("");
      if (nextPath && nextPath.startsWith("/")) {
        navigate(nextPath, { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!memberAuthChecked) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <LoadingState label="Checking member session..." />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Student Member Portal"
        title={memberUser ? `Welcome, ${memberUser.name}` : "Member Sign In & Registration"}
        description="Sign in with your student account to register for campus workshops, track upcoming study jams, and manage your AWS Student Builder Group profile."
      />

      <section className="mx-auto max-w-5xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        {memberUser ? (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="glass-card border-aws-blue/35 p-6 sm:p-7 lg:col-span-5">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-aws-blue/15 text-aws-blue">
                  <UserCheck className="h-6 w-6" />
                </div>
                <div>
                  <span className="font-mono text-xs text-aws-emerald">Active Member</span>
                  <h2 className="font-display text-xl font-bold text-white">{memberUser.name}</h2>
                </div>
              </div>

              <dl className="mt-6 space-y-3 border-t border-white/10 pt-5 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-400">Email</dt>
                  <dd className="font-mono text-xs text-slate-200">{memberUser.email}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-400">Department</dt>
                  <dd className="font-semibold text-white">{memberUser.department}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-400">Academic Year</dt>
                  <dd className="font-semibold text-white">{memberUser.year}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-400">Registrations</dt>
                  <dd className="font-mono text-aws-orange">
                    {memberUser.rsvpEventIds.length} event(s)
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => void logoutMember()}
                className="btn-aws-secondary mt-6 w-full"
              >
                <LogOut className="h-4 w-4 text-aws-orange" />
                Sign Out
              </button>
            </div>

            <div className="glass-card p-6 sm:p-7 lg:col-span-7">
              <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
                  <CalendarCheck2 className="h-5 w-5 text-aws-orange" />
                  Your Registered Events
                </h2>
                <Link to="/events" className="text-xs font-semibold text-aws-blue hover:underline">
                  Browse All Events →
                </Link>
              </div>

              <div className="mt-5 space-y-3">
                {memberUser.rsvpEventIds.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-navy-950/60 p-5 text-sm text-slate-400">
                    You have not registered for any events yet. Visit the{" "}
                    <Link to="/events" className="text-aws-orange underline">
                      Events page
                    </Link>{" "}
                    to register for upcoming workshops and study jams.
                  </div>
                ) : (
                  (data?.events || [])
                    .filter((e) => memberUser.rsvpEventIds.includes(e.id))
                    .map((evt) => {
                      const reg = myRegistrations.find(
                        (r) => r.eventId === evt.id && r.status !== "cancelled"
                      );
                      return (
                        <div
                          key={evt.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-navy-950/70 p-4"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[11px] text-aws-blue">
                                {evt.category} • {evt.date}
                              </span>
                              {reg && (
                                <span className="rounded bg-aws-orange/15 px-2 py-0.5 font-mono text-[10px] font-bold text-aws-orange">
                                  {reg.id} • {reg.experienceLevel}
                                </span>
                              )}
                            </div>
                            <h3 className="font-display text-base font-bold text-white">
                              {evt.title}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Cancel your registration for "${evt.title}"?`
                                )
                              ) {
                                void cancelEventRegistration(evt.id);
                              }
                            }}
                            className="rounded-lg border border-white/15 px-3 py-1.5 font-mono text-xs text-slate-300 hover:border-red-400 hover:text-red-300"
                          >
                            Cancel Registration
                          </button>
                        </div>
                      );
                    })
                )}
              </div>

              {myRegistrations.some((r) => r.status === "cancelled") && (
                <div className="mt-7 border-t border-white/10 pt-5">
                  <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-300">
                    Cancelled Registrations
                  </h3>
                  <div className="mt-3 space-y-2.5">
                    {myRegistrations
                      .filter((r) => r.status === "cancelled")
                      .map((reg) => {
                        const evt = (data?.events || []).find((e) => e.id === reg.eventId);
                        const byAdmin = reg.cancelledBy === "admin";
                        return (
                          <div
                            key={reg.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-navy-950/50 px-4 py-3 text-xs"
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-[10px] text-slate-400">
                                  {reg.id}
                                </span>
                                <span
                                  className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                                    byAdmin
                                      ? "bg-red-500/20 text-red-300"
                                      : "bg-amber-500/20 text-amber-300"
                                  }`}
                                >
                                  {byAdmin ? "Cancelled by Admin" : "Cancelled by You"}
                                </span>
                              </div>
                              <p className="mt-1 font-semibold text-white">
                                {evt?.title || reg.eventId}
                              </p>
                            </div>
                            <span className="font-mono text-[11px] text-slate-400">
                              {reg.cancelledAt
                                ? new Date(reg.cancelledAt).toLocaleString()
                                : new Date(reg.createdAt).toLocaleString()}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-md">
            {nextPath && (
              <div
                role="status"
                className="mb-4 flex items-center gap-2.5 rounded-xl border border-aws-orange/40 bg-aws-orange/10 p-3.5 text-xs text-amber-200"
              >
                <Lock className="h-4 w-4 shrink-0 text-aws-orange" />
                <span>
                  Please sign in or register a student account to access{" "}
                  <strong className="font-mono text-white">{nextPath}</strong>.
                </span>
              </div>
            )}
            <div className="glass-card border-aws-blue/35 p-6 sm:p-8">
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-navy-950/80 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError(null);
                  }}
                  className={`rounded-lg py-2 font-display text-sm font-semibold transition ${
                    mode === "login"
                      ? "bg-aws-orange text-navy-950"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setError(null);
                  }}
                  className={`rounded-lg py-2 font-display text-sm font-semibold transition ${
                    mode === "register"
                      ? "bg-aws-orange text-navy-950"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  Create Account
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {mode === "register" && (
                  <>
                    <div>
                      <label htmlFor="user-name" className="label-universe">
                        Full Name
                      </label>
                      <input
                        id="user-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Aarav Deshmukh"
                        className="input-universe"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="user-dept" className="label-universe">
                          Department
                        </label>
                        <select
                          id="user-dept"
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          className="input-universe"
                        >
                          <option value="CSE">CSE</option>
                          <option value="IT">IT</option>
                          <option value="AIML">CSE (AI &amp; ML)</option>
                          <option value="DS">Data Science</option>
                          <option value="Cyber">Cyber Security</option>
                          <option value="ECE">ECE</option>
                          <option value="Other">Other RBU</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="user-year" className="label-universe">
                          Year
                        </label>
                        <select
                          id="user-year"
                          value={year}
                          onChange={(e) => setYear(e.target.value)}
                          className="input-universe"
                        >
                          <option value="1st Year">1st Year</option>
                          <option value="2nd Year">2nd Year</option>
                          <option value="3rd Year">3rd Year</option>
                          <option value="4th Year">4th Year</option>
                          <option value="PG">M.Tech / MCA</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label htmlFor="user-email" className="label-universe">
                    Email Address
                  </label>
                  <input
                    id="user-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@rknec.edu"
                    className="input-universe"
                  />
                </div>

                <div>
                  <label htmlFor="user-password" className="label-universe">
                    Password {mode === "register" && <span className="text-slate-400">(8+ chars)</span>}
                  </label>
                  <input
                    id="user-password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-universe"
                  />
                </div>

                <button type="submit" disabled={submitting} className="btn-aws-primary w-full">
                  {mode === "register" ? (
                    <>
                      <UserPlus className="h-4 w-4" />
                      {submitting ? "Creating Account..." : "Register Student Account"}
                    </>
                  ) : (
                    <>
                      <LogIn className="h-4 w-4" />
                      {submitting ? "Signing In..." : "Sign In"}
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
