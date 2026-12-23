import React, { useState } from "react";
import { CheckCircle2, ExternalLink, Handshake, Send } from "lucide-react";
import { ClickableImage } from "../components/common/ClickableImage";
import { PageHeader } from "../components/common/PageHeader";
import { EmptyState, ErrorState, LoadingState, useSeoTitle } from "../components/common/StateViews";
import { useUniverse } from "../context/UniverseContext";
import { api } from "../lib/api";
import type { CollaboratorInquiry } from "../types/universe";

export function CollaboratorsPage() {
  useSeoTitle(
    "Collaborators",
    "Partner with the AWS Student Builder Group at Ramdeobaba University, Nagpur as a sponsor, mentor, industry partner, or tech community."
  );
  const { data, loading, error, refreshUniverse } = useUniverse();

  const [organization, setOrganization] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [type, setType] = useState<CollaboratorInquiry["type"]>("Industry Partner");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);
    try {
      await api.submitCollaboratorInquiry({
        organization,
        contactName,
        email,
        type,
        message,
      });
      setSubmitted(true);
      setOrganization("");
      setContactName("");
      setEmail("");
      setMessage("");
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to submit inquiry.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !data) return <div className="mx-auto max-w-7xl px-4 py-12"><LoadingState /></div>;
  if (error && !data) return <div className="mx-auto max-w-7xl px-4 py-12"><ErrorState message={error} onRetry={refreshUniverse} /></div>;
  if (!data) return null;

  return (
    <div>
      <PageHeader
        eyebrow="Collaborators & Partners"
        title="Partner With RBU Cloud Builders"
        description="We collaborate with industry engineering teams, cloud sponsors, mentors, and tech communities to empower student cloud builders in Nagpur."
      />

      <section className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Existing Collaborator Cards */}
          <div className="lg:col-span-6">
            <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-white">
              <Handshake className="h-5 w-5 text-aws-orange" />
              Featured Collaborators
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Editable partner profiles managed in the Admin Panel.
            </p>

            <div className="mt-6 space-y-4">
              {data.collaborators.length === 0 ? (
                <EmptyState
                  title="No Collaborators Listed Yet"
                  description="Partners and sponsors added in /admin will appear here."
                />
              ) : (
                data.collaborators.map((col) => (
                  <article key={col.id} className="glass-card-hover p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-navy-850">
                          <ClickableImage
                            src={col.logoUrl}
                            fallbackSrc="/assets/placeholders/partner-emblem.jpg"
                            alt={col.name}
                            caption={`${col.name} (${col.tier})`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div>
                          <span className="rounded-full bg-aws-purple/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-aws-purple">
                            {col.tier}
                          </span>
                          <h3 className="mt-1 font-display text-lg font-bold text-white">
                            {col.name}
                          </h3>
                        </div>
                      </div>

                      {col.websiteUrl && (
                        <a
                          href={col.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-aws-blue hover:text-aws-orange"
                        >
                          Visit
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-slate-300">{col.description}</p>
                  </article>
                ))
              )}
            </div>
          </div>

          {/* Collaborator Inquiry Form */}
          <div className="lg:col-span-6">
            <div className="glass-card border-aws-blue/30 p-6 sm:p-8">
              <span className="font-mono text-xs font-semibold uppercase tracking-widest text-aws-blue">
                Collaborator Contact
              </span>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                Send a Partnership or Mentorship Inquiry
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Interested in sponsoring a campus hackathon, mentoring a study jam, or speaking at
                Ramdeobaba University? Reach our chapter leads directly.
              </p>

              {submitted ? (
                <div className="mt-6 rounded-2xl border border-aws-emerald/40 bg-aws-emerald/10 p-6 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-aws-emerald" />
                  <h3 className="mt-3 font-display text-lg font-bold text-white">
                    Collaboration Inquiry Received
                  </h3>
                  <p className="mt-1 text-sm text-slate-300">
                    Your inquiry has been stored in the chapter database for review in the Admin Panel.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="btn-aws-secondary mt-5"
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  {submitError && (
                    <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
                      {submitError}
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="collab-org" className="label-universe">
                        Organization / Company
                      </label>
                      <input
                        id="collab-org"
                        type="text"
                        required
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="e.g. Cloud Partner / Community"
                        className="input-universe"
                      />
                    </div>
                    <div>
                      <label htmlFor="collab-name" className="label-universe">
                        Contact Name
                      </label>
                      <input
                        id="collab-name"
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Your full name"
                        className="input-universe"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="collab-email" className="label-universe">
                        Work / Official Email
                      </label>
                      <input
                        id="collab-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@organization.com"
                        className="input-universe"
                      />
                    </div>
                    <div>
                      <label htmlFor="collab-type" className="label-universe">
                        Collaboration Type
                      </label>
                      <select
                        id="collab-type"
                        value={type}
                        onChange={(e) => setType(e.target.value as CollaboratorInquiry["type"])}
                        className="input-universe"
                      >
                        <option value="Industry Partner">Industry Partner</option>
                        <option value="Sponsor">Sponsor</option>
                        <option value="Mentor">Mentor / Speaker</option>
                        <option value="Campus Community">Campus / Tech Community</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="collab-msg" className="label-universe">
                      Proposal Details
                    </label>
                    <textarea
                      id="collab-msg"
                      rows={4}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share how you would like to collaborate with RBU Nagpur student builders..."
                      className="input-universe"
                    />
                  </div>

                  <button type="submit" disabled={submitting} className="btn-aws-primary w-full">
                    <Send className="h-4 w-4" />
                    {submitting ? "Sending Inquiry..." : "Submit Collaborator Inquiry"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
