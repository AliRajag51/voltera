"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Mail,
  Phone,
  MessageCircle,
  Headphones,
  ChevronRight,
} from "lucide-react";
import CustomSelect from "@/components/CustomSelect";

const email = "support@volterasciences.com";
const phone = "(754) 335-5276";
const phoneNumber = "+17543355276";
const subjects = [
  "Product question",
  "Order support",
  "Laboratory documentation",
  "General inquiry",
];
const fieldClass =
  "w-full rounded-xl border border-primary/15 bg-primary-soft/40 px-4 text-base text-primary outline-none transition-colors placeholder:text-muted focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/10";
const labelClass = "mb-2 block text-ng-data font-semibold text-primary";

export default function ContactPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: subjects[0],
    message: "",
  });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const update = (event) => {
    setForm((value) => ({ ...value, [event.target.name]: event.target.value }));
    setNotice("");
    setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    if (sending || !event.currentTarget.reportValidity()) return;
    const company_website = event.currentTarget.elements.company_website?.value || "";
    setSending(true);
    setNotice("");
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, company_website }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "");
      setNotice(data.message || "Thank you. Your message has been sent.");
      setForm({ name: "", email: "", subject: subjects[0], message: "" });
    } catch (failure) {
      setError(
        failure.message && failure.name === "Error"
          ? failure.message
          : `We couldn't confirm that your message was sent. Please email ${email} instead.`,
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="bg-surface min-h-screen">
      <header className="relative isolate overflow-hidden border-b border-border page-hero-background pt-28 pb-10 sm:pt-32 lg:pt-36 lg:pb-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_50%,rgba(214,166,79,0.12),transparent_55%)]" />

          <div className="absolute inset-0 bg-linear-to-b from-white/5 via-transparent to-transparent" />

          <Headphones
            strokeWidth={0.7}
            className="absolute -right-10 -bottom-20 size-72 rotate-[-15deg] text-[var(--gold-deep)]/15 sm:right-12 sm:size-96"
          />
        </div>

        <div className="page-shell relative">
          <nav
            aria-label="Breadcrumb"
            className="mb-5 flex items-center gap-2 text-ng-data text-muted"
          >
            <Link
              href="/"
              className="transition-colors duration-300 hover:text-[var(--gold-deep)]"
            >
              Home
            </Link>

            <ChevronRight
              size={15}
              aria-hidden="true"
              className="text-[var(--gold-deep)]/80"
            />

            <span aria-current="page" className="font-semibold text-[var(--gold-deep)]">
              Contact
            </span>
          </nav>

          <h1 className="section-heading text-primary">
            We're Here to{" "}
            <span className="text-[var(--gold-deep)]">
              Help.
            </span>
          </h1>

          <p className="mt-5 max-w-xl font-sans text-base leading-[1.8] text-muted sm:text-[17px]">
            Have a question about our research products, an order, or product
            documentation? Get in touch with our team.
          </p>
        </div>
      </header>

      <section className="px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mx-auto grid max-w-7xl items-start gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:gap-10">
          <section
            aria-labelledby="contact-form-heading"
            className="border-border shadow-primary/5 min-w-0 overflow-hidden rounded-2xl border bg-white shadow-lg"
          >
            <div
              aria-hidden="true"
              className="from-secondary-dark via-accent-light to-secondary-dark h-[3px] bg-linear-to-r"
            />
            <div className="p-5 sm:p-8">
              <header className="border-border mb-6 border-b pb-5">
                <h2
                  id="contact-form-heading"
                  className="font-heading text-primary text-2xl sm:text-[30px]"
                >
                  Send Us a Message
                </h2>
                <p className="text-muted mt-3 text-base leading-7">
                  Fill in the details below and let us know how we can help.
                </p>
              </header>
              <form onSubmit={submit} className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className={labelClass}>
                      Full Name <span className="text-secondary-dark">*</span>
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      required
                      autoComplete="name"
                      value={form.name}
                      onChange={update}
                      placeholder="Enter your full name"
                      className={`${fieldClass} h-13`}
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className={labelClass}>
                      Email Address{" "}
                      <span className="text-secondary-dark">*</span>
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      value={form.email}
                      onChange={update}
                      placeholder="you@example.com"
                      className={`${fieldClass} h-13`}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="contact-subject" className={labelClass}>
                    What Can We Help With?
                  </label>
                  <CustomSelect
                    id="contact-subject"
                    value={form.subject}
                    onChange={(event) =>
                      update({
                        target: { name: "subject", value: event.target.value },
                      })
                    }
                    placeholder="Select a subject"
                    className="w-full"
                    options={subjects.map((subject) => ({
                      value: subject,
                      label: subject,
                    }))}
                    triggerClassName="h-13! rounded-xl! border-primary/15! bg-primary-soft/40! text-base! text-primary!"
                    dropdownClassName="border-border! shadow-lg!"
                  />
                </div>
                <div>
                  <label htmlFor="contact-message" className={labelClass}>
                    Your Message <span className="text-secondary-dark">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    required
                    minLength={10}
                    rows={6}
                    value={form.message}
                    onChange={update}
                    placeholder="Tell us how we can help..."
                    className={`${fieldClass} resize-y py-4 leading-relaxed`}
                  />
                </div>
                {/* Hidden from people; only bots fill it in. */}
                <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
                  <input type="text" name="company_website" tabIndex={-1} autoComplete="off" />
                </div>
                <div className="border-border border-t pt-5">
                  <button
                    type="submit"
                    disabled={sending}
                    aria-busy={sending}
                    className="disabled:cursor-wait disabled:opacity-60 btn-primary h-13 w-full gap-2 px-7 text-base sm:w-auto"
                  >
                    {sending ? "Sending…" : "Send Message"} <ArrowUpRight size={19} />
                  </button>
                  {notice && (
                    <p
                      role="status"
                      className="border-primary/10 bg-primary-soft text-primary mt-4 flex items-start gap-2 rounded-xl border p-4 text-ng-body leading-relaxed"
                    >
                      <CheckCircle2 size={18} className="shrink-0" />
                      {notice}
                    </p>
                  )}
                  {error && (
                    <p
                      role="alert"
                      className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-ng-body leading-relaxed text-red-700"
                    >
                      {error}
                    </p>
                  )}
                </div>
              </form>
            </div>
          </section>

          <aside aria-label="Contact information" className="min-w-0 space-y-5">
            <section className="border-border shadow-primary/5 overflow-hidden rounded-2xl border bg-white shadow-lg">
              <header className="from-primary-light via-accent to-primary relative isolate overflow-hidden bg-linear-to-br p-6 sm:p-7">
                <Headphones
                  aria-hidden="true"
                  strokeWidth={0.8}
                  className="pointer-events-none absolute -right-5 -bottom-12 -z-10 size-44 text-white/10"
                />
                <p className="text-accent-light mb-2 text-ng-label font-bold tracking-widest uppercase">
                  Contact Information
                </p>
                <h2 className="font-heading text-2xl text-white">
                  Get in Touch
                </h2>
                <p className="mt-3 text-base leading-7 text-white/90">
                  Reach our team directly for product inquiries, order support,
                  or general questions.
                </p>
              </header>
              <div
                aria-hidden="true"
                className="from-secondary-dark via-accent-light to-secondary-dark h-[3px] bg-linear-to-r"
              />
              <div className="divide-border divide-y px-5 sm:px-6">
                <div className="flex items-start gap-4 py-6">
                  <span className="border-secondary/30 bg-primary-soft text-primary flex size-12 shrink-0 items-center justify-center rounded-xl border">
                    <Mail size={23} strokeWidth={1.7} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-heading text-primary text-lg">
                      Email Us
                    </h3>
                    <a
                      href={`mailto:${email}`}
                      className="text-primary hover:text-secondary-dark mt-2 block text-base font-semibold wrap-break-word transition-colors"
                    >
                      {email}
                    </a>
                    <p className="text-muted mt-1 text-ng-body">
                      Product and order inquiries
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-4 py-6">
                  <span className="border-secondary/30 bg-primary-soft text-primary flex size-12 shrink-0 items-center justify-center rounded-xl border">
                    <Phone size={23} strokeWidth={1.7} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-heading text-primary text-lg">
                      Call or Text Us
                    </h3>
                    <a
                      href={`tel:${phoneNumber}`}
                      className="text-primary hover:text-secondary-dark mt-2 block text-base font-semibold transition-colors"
                    >
                      {phone}
                    </a>
                    <p className="text-muted mt-1 text-ng-body">
                      Connect with our support team.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <a
                        href={`tel:${phoneNumber}`}
                        className="btn-primary h-10 gap-2 px-4 text-ng-data"
                      >
                        <Phone size={16} /> Call Us
                      </a>
                      <a
                        href={`sms:${phoneNumber}`}
                        className="border-primary/20 text-primary hover:border-secondary hover:bg-primary-soft inline-flex h-10 items-center justify-center gap-2 rounded-full border px-4 text-ng-data font-semibold transition-colors"
                      >
                        <MessageCircle size={16} /> Text Us
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </section>
            <section className="border-secondary/25 bg-secondary/5 rounded-2xl border p-5 sm:p-6">
              <h2 className="font-heading text-primary text-lg">
                Looking for Answers?
              </h2>
              <p className="text-muted mt-2 text-base leading-7">
                Explore our frequently asked questions for helpful information
                about products and orders.
              </p>
              <Link
                href="/faqs"
                className="text-primary hover:text-secondary-dark mt-4 inline-flex items-center gap-2 text-ng-data font-bold transition-colors"
              >
                View FAQs <ArrowUpRight size={17} />
              </Link>
            </section>
          </aside>
        </div>
      </section>
    </main>
  );
}
