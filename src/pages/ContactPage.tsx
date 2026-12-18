import React, { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Globe, Handshake, Mail, MapPin, Send } from "lucide-react";
import { PageHeader } from "../components/common/PageHeader";
import { useSeoTitle } from "../components/common/StateViews";
import { api } from "../lib/api";

export function ContactPage() {
  useSeoTitle("Contact", "Contact the AWS Student Builder Group at Ramdeobaba University, Nagpur.");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.submitContact({ name, email, subject, message });
      setSent(true);
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Get in Touch"
        title="Contact AWS Student Builder Group"
        description="Have questions about workshops, certification study jams, or student membership at Ramdeobaba University, Nagpur? Send us a message."
      />

      <section className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="glass-card p-6">
              <h2 className="font-display text-xl font-bold text-white">Campus Location</h2>
              <p className="mt-3 flex items-start gap-3 text-sm text-slate-300">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-aws-orange" />
                <span>
                  Ramdeobaba University (RBU)
                  <br />
                  Katol Road, Gittikhadan
                  <br />
                  Nagpur – 440013, Maharashtra, India
                </span>
              </p>

              <div className="mt-5 space-y-2 border-t border-white/10 pt-5 text-sm text-slate-300">
                <p className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-aws-blue" />
                  <span>Contact channel configurable in chapter settings</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Globe className="h-4 w-4 text-aws-purple" />
                  <span>Community Links: LinkedIn • GitHub • Discord • Meetup</span>
                </p>
              </div>
            </div>

            <div className="glass-card border-aws-purple/30 p-6">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold text-white">
                <Handshake className="h-5 w-5 text-aws-purple" />
                Representing an Organization or Sponsor?
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                Use our dedicated Collaborator Contact portal for sponsorships, speaker sessions,
                and industry partnerships.
              </p>
              <Link to="/collaborators" className="btn-aws-secondary mt-4">
                Go to Collaborators Portal →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="glass-card border-aws-blue/30 p-6 sm:p-8">
              <h2 className="font-display text-2xl font-bold text-white">Send a Message</h2>
              <p className="mt-1 text-sm text-slate-400">
                Messages are stored securely and reviewed by authorized chapter moderators in /admin.
              </p>

              {sent ? (
                <div className="mt-6 rounded-2xl border border-aws-emerald/40 bg-aws-emerald/10 p-6 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-aws-emerald" />
                  <h3 className="mt-3 font-display text-lg font-bold text-white">Message Sent</h3>
                  <p className="mt-1 text-sm text-slate-300">
                    Thank you for reaching out to the AWS Student Builder Group at Ramdeobaba University!
                  </p>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="btn-aws-secondary mt-5"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  {error && (
                    <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
                      {error}
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-name" className="label-universe">
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className="input-universe"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="label-universe">
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="input-universe"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-subject" className="label-universe">
                      Subject
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Workshop inquiry, membership, speaking..."
                      className="input-universe"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="label-universe">
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Write your message..."
                      className="input-universe"
                    />
                  </div>

                  <button type="submit" disabled={submitting} className="btn-aws-primary w-full">
                    <Send className="h-4 w-4" />
                    {submitting ? "Sending..." : "Send Message"}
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
