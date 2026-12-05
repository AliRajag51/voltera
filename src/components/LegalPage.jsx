"use client";

import { useState } from "react";
import Link from "next/link";

import {
  FileText,
  ChevronDown,
  ChevronRight,
  ArrowUpRight,
  Mail,
  ShieldCheck,
  Truck,
  Clock3,
  PackageCheck,
  LockKeyhole,
  RefreshCcw,
  ClipboardCheck,
  Check,
  ShoppingBag,
  Package,
  MapPin,
  Headset,
  Scale,
  Database,
  UserCheck,
} from "lucide-react";

// ==========================================
// POLICY CONFIGURATION
// ==========================================

const POLICY_CONFIG = {
  shipping: {
    badge: "Shipping & Delivery Policy",
    title: "Shipping",
    highlight: "Policy",
    icon: Truck,
    description:
      "Learn more about our shipping process, available delivery options, order processing, tracking, and important information before placing an order.",

    snapshotTitle: "Shipping Snapshot",
    factsTitle: "Shipping Quick Facts",
    flowBadge: "Shipping process",
    flowTitle: "How your shipment",
    flowHighlight: "moves.",
    flowDescription:
      "From order review through carrier delivery, these are the main stages of a shipment.",

    features: [
      {
        icon: Truck,
        title: "Complimentary Shipping",
        description: "Review eligibility for complimentary ground shipping.",
      },
      {
        icon: Clock3,
        title: "Same-Day Processing",
        description:
          "Learn about order processing and applicable cutoff times.",
      },
      {
        icon: PackageCheck,
        title: "Expedited Options",
        description: "Available shipping options are displayed at checkout.",
      },
      {
        icon: MapPin,
        title: "Tracking Provided",
        description: "Review shipment tracking and delivery information.",
      },
    ],

    steps: [
      {
        icon: ShoppingBag,
        title: "Order Placed",
        description: "Your order is submitted for review.",
      },
      {
        icon: ClipboardCheck,
        title: "Order Review",
        description: "Order and payment details are reviewed.",
      },
      {
        icon: Package,
        title: "Prepared for Shipment",
        description: "Approved orders are prepared for dispatch.",
      },
      {
        icon: Truck,
        title: "Tracking Sent",
        description: "Tracking information becomes available.",
      },
      {
        icon: MapPin,
        title: "Delivery",
        description: "Delivery depends on carrier and destination.",
      },
    ],

    ctaTitle: "Need help with a",
    ctaHighlight: "shipment?",
    ctaDescription:
      "Contact our support team for assistance with tracking, shipping services, order status, or delivery concerns.",
  },

  terms: {
    badge: "Terms of Service",
    title: "Terms &",
    highlight: "Conditions",
    icon: Scale,

    description:
      "Review the terms and conditions governing your access to our website, research products, orders, and services.",

    snapshotTitle: "Terms Snapshot",
    factsTitle: "Important Guidelines",
    flowBadge: "Terms overview",
    flowTitle: "Understanding our",
    flowHighlight: "terms.",
    flowDescription:
      "Follow the key responsibilities involved in accessing the site and ordering research products.",

    features: [
      {
        icon: FileText,
        title: "Website Terms",
        description: "Understand the terms governing website access and use.",
      },
      {
        icon: ShieldCheck,
        title: "Research Use",
        description: "Review the intended use of our research products.",
      },
      {
        icon: ShoppingBag,
        title: "Orders & Payments",
        description: "Learn about applicable purchasing conditions.",
      },
      {
        icon: UserCheck,
        title: "Responsibilities",
        description: "Understand the responsibilities outlined in our terms.",
      },
    ],

    steps: [
      {
        icon: FileText,
        title: "Read the Terms",
        description:
          "Review the terms and related policies before using the site or ordering.",
      },
      {
        icon: UserCheck,
        title: "Check Eligibility",
        description:
          "Confirm purchaser qualifications and applicable local requirements.",
      },
      {
        icon: ShieldCheck,
        title: "Research Use",
        description:
          "Products are designated for lawful laboratory research and analytical use.",
      },
      {
        icon: ShoppingBag,
        title: "Place an Order",
        description:
          "Orders are subject to review, acceptance, and availability.",
      },
      {
        icon: ClipboardCheck,
        title: "Follow Responsibilities",
        description:
          "Observe the handling, storage, and other obligations in these terms.",
      },
    ],

    ctaTitle: "Questions about our",
    ctaHighlight: "terms?",
    ctaDescription:
      "Contact our team for assistance understanding our terms, conditions, and customer guidelines.",
  },

  privacy: {
    badge: "Data & Privacy Policy",
    title: "Privacy",
    highlight: "Policy",
    icon: LockKeyhole,

    description:
      "Learn about how personal information is collected, used, and handled when interacting with Voltera Sciences.",

    snapshotTitle: "Privacy Snapshot",
    factsTitle: "Privacy Quick Facts",
    flowBadge: "Privacy overview",
    flowTitle: "Understanding your",
    flowHighlight: "privacy.",
    flowDescription:
      "Review the information covered by this policy and the choices it describes.",

    features: [
      {
        icon: Database,
        title: "Information Collection",
        description:
          "Learn what information may be collected through our website.",
      },
      {
        icon: LockKeyhole,
        title: "Data Protection",
        description: "Review information about our data-handling practices.",
      },
      {
        icon: ShieldCheck,
        title: "Information Usage",
        description: "Understand how collected information may be used.",
      },
      {
        icon: UserCheck,
        title: "Privacy Rights",
        description: "Review applicable privacy rights and preferences.",
      },
    ],

    steps: [
      {
        icon: Database,
        title: "Information Collected",
        description:
          "Review information provided directly and technical information that may be collected.",
      },
      {
        icon: LockKeyhole,
        title: "Payment Details",
        description:
          "Payment information is handled by third-party payment providers.",
      },
      {
        icon: ShieldCheck,
        title: "How It Is Used",
        description:
          "Information may support orders, service, security, and legal obligations.",
      },
      {
        icon: UserCheck,
        title: "Limited Sharing",
        description:
          "Review service-provider sharing and other disclosures described below.",
      },
      {
        icon: FileText,
        title: "Your Choices",
        description:
          "Review cookie settings, marketing preferences, and applicable privacy rights.",
      },
    ],

    ctaTitle: "Questions about your",
    ctaHighlight: "privacy?",
    ctaDescription:
      "Contact our support team with questions regarding personal information and our privacy practices.",
  },

  refund: {
    badge: "Refund & Return Policy",
    title: "Refund &",
    highlight: "Return Policy",
    icon: RefreshCcw,
    description: "Last updated: December 2026",
    snapshotTitle: "Refund Snapshot",
    factsTitle: "Refund Quick Facts",
    flowBadge: "How to Submit a Claim",
    flowTitle: "How to Submit",
    flowHighlight: "a Claim",
    flowDescription:
      "Email support@volterasciences.com within the applicable window (48 hours of delivery, or 14 days of the ship date for lost packages) and include:",

    snapshot: [
      {
        title: "All Sales Are Final, With Stated Exceptions",
        description:
          "ALL SALES ARE FINAL. Because of the nature, integrity and chain of custody requirements of research materials, all sales are final except as expressly provided in this policy or as required by law.",
      },
      {
        title: "Eligibility Requirements",
        description:
          "Issues must be reported within 48 hours of delivery. Lost package claims follow the timeline in section 05.",
      },
      {
        title: "How Approved Claims Are Resolved",
        description: "Review: we respond to every claim within 1 business day.",
      },
      {
        title: "Refund Method and Timing",
        description:
          "Approved refunds are processed within 5 business days of approval. Your bank or card issuer may take another 5 to 10 business days to post it.",
      },
    ],
    features: [
      {
        icon: PackageCheck,
        title: "Fulfillment errors",
        description:
          "Fulfillment errors: an incorrect item, incorrect strength or missing item, verified against our packing records",
      },
      {
        icon: Truck,
        title: "Damage in transit",
        description:
          "Damage in transit, reported within 48 hours of delivery with photos",
      },
      {
        icon: Package,
        title: "Packages lost in transit",
        description:
          "Packages lost in transit, confirmed by the carrier, when shipping protection was purchased at checkout",
      },
      {
        icon: ClipboardCheck,
        title: "Ordering errors",
        description:
          "Ordering errors: the wrong product, strength or quantity, if the item is unopened and reported within 48 hours of delivery. Eligible for store credit or exchange only. Return shipping is the customer's responsibility.",
      },
    ],
    quickFacts: [
      {
        title: "Return Authorization",
        description:
          "If a return is authorized, we'll send return instructions.",
      },
      {
        title: "Inspection",
        description:
          "Inspection: returned items are inspected within 3 business days of arrival. Resolutions are issued only after the item passes inspection.",
      },
      {
        title: "Shipping protection",
        description:
          "Shipping protection is non-refundable once an order has shipped.",
      },
      {
        title: "Order Cancellation",
        description:
          "Once a shipping label is created, orders can't be cancelled, changed, combined or redirected.",
      },
    ],
    steps: [
      {
        icon: ShoppingBag,
        title: "Your order number",
        description:
          "Your order number and, for shipping issues, the tracking number",
      },
      {
        icon: PackageCheck,
        title: "The affected item",
        description:
          "The affected item and the lot number shown on the vial label",
      },
      {
        icon: FileText,
        title: "A description of the issue",
        description: "A description of the issue and when it was discovered",
      },
      {
        icon: ClipboardCheck,
        title: "Clear photos",
        description:
          "Clear photos of the outer packaging, the shipping label and the product as received",
      },
      {
        icon: Package,
        title: "IMPORTANT",
        description:
          "Please keep all packaging until your claim is resolved. Carriers and shipping protection providers often require it for inspection.",
      },
    ],
    ctaTitle: "Questions?",
    ctaHighlight: "",
    ctaDescription: "Contact our support team through the Contact page.",
  },
};

// ==========================================
// HELPERS
// ==========================================

const getSectionId = (index) => `policy-section-${index + 1}`;

const getTitle = (text = "") => text.replace(/^\d+[.)]\s*/, "");

function getPolicyType(title = "") {
  const text = title.toLowerCase();

  if (text.includes("shipping")) return "shipping";
  if (text.includes("privacy")) return "privacy";

  if (text.includes("refund") || text.includes("return")) {
    return "refund";
  }

  return "terms";
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function LegalPage({ title, description, sections = [] }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const config = POLICY_CONFIG[getPolicyType(title)];

  const PolicyIcon = config.icon;

  const navigation = (
    <nav aria-label="Policy sections" className="space-y-1 p-2.5">
      {sections.map((section, index) => (
        <a
          key={index}
          href={`#${getSectionId(index)}`}
          onClick={() => setMobileNavOpen(false)}
          className="group text-ng-data text-muted hover:bg-primary-soft hover:text-primary flex items-center justify-between gap-3 rounded-lg px-3 py-3 leading-relaxed transition-colors"
        >
          <span>{getTitle(section.title)}</span>

          <span className="shrink-0 font-semibold text-[var(--gold-deep)]">
            {String(index + 1).padStart(2, "0")}
          </span>
        </a>
      ))}
    </nav>
  );

  return (
    <main className="min-h-screen bg-white">
      {/* ==========================================
          POLICY HERO
      ========================================== */}

      <header className="page-hero-background border-border relative isolate border-b pt-28 pb-10 sm:pt-32 lg:pt-36 lg:pb-14">
        <div className="page-shell">
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-16">
            {/* LEFT HERO CONTENT */}

            <div className="max-w-2xl">
              <span className="text-ng-label inline-flex items-center gap-2 rounded-full border border-[var(--gold-deep)]/20 bg-[#FFF9EF] px-3 py-1.5 font-semibold tracking-wider text-[var(--gold-deep)] uppercase">
                <PolicyIcon size={14} />

                {config.badge}
              </span>

              <h1 className="font-heading text-primary mt-5 text-[clamp(32px,5vw,60px)] leading-[1.08] font-semibold tracking-[-0.04em]">
                {config.title}{" "}
                <span className="text-[var(--gold-deep)]">
                  {config.highlight}
                </span>
              </h1>

              <p className="text-ng-body text-muted mt-5 max-w-xl font-sans leading-[1.8] sm:text-base">
                {description || config.description}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/shop"
                  className="btn-hero-primary inline-flex items-center gap-2 px-5 py-3"
                >
                  Shop Products
                  <ArrowUpRight size={16} />
                </Link>

                <a
                  href="#policy-content"
                  className="border-primary/15 text-ng-data text-primary hover:bg-primary-soft inline-flex items-center justify-center rounded-full border bg-white px-5 py-3 font-semibold transition-colors"
                >
                  Read Policy
                </a>
              </div>
            </div>

            {/* RIGHT POLICY SNAPSHOT */}

            <aside className="border-primary/10 rounded-[24px] border bg-white p-5 shadow-[0_12px_40px_rgba(21,46,77,0.06)] sm:p-6">
              <div className="flex size-10 items-center justify-center rounded-xl border border-[var(--gold-deep)]/20 bg-[#FFF9EF] text-[var(--gold-deep)]">
                <PolicyIcon size={21} strokeWidth={1.7} />
              </div>

              <h2 className="font-heading text-primary mt-3 text-xl font-semibold">
                {config.snapshotTitle}
              </h2>

              <p className="text-ng-data text-muted mt-2 leading-relaxed">
                Important information at a glance.
              </p>

              <div className="mt-4 space-y-2">
                {(config.snapshot ?? config.features).map((feature) => (
                  <div
                    key={feature.title}
                    className="border-primary/10 rounded-xl border bg-[#F7F9FC] px-3.5 py-3"
                  >
                    <span className="text-ng-label block font-bold tracking-wide text-[var(--gold-deep)] uppercase">
                      {feature.title}
                    </span>

                    <p className="text-ng-data text-primary mt-1 leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </header>

      {/* ==========================================
          FOUR FEATURE CARDS
      ========================================== */}

      <section
        aria-label="Policy highlights"
        className="px-2.5 py-10 sm:px-6 lg:px-8 lg:py-14"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {config.features.map(({ icon: Icon, title, description }) => (
            <article
              key={title}
              className="border-primary/10 rounded-[20px] border bg-[#FAFBFC] p-4 transition-all duration-300 hover:border-[var(--gold-deep)]/30 hover:bg-white hover:shadow-sm sm:p-5"
            >
              <div className="flex size-10 items-center justify-center rounded-xl border border-[var(--gold-deep)]/15 bg-[#FFF9EF] text-[var(--gold-deep)]">
                <Icon size={21} strokeWidth={1.7} />
              </div>

              <h3 className="font-heading text-ng-body text-primary mt-4 leading-tight font-semibold sm:text-base">
                {title}
              </h3>

              <p className="text-ng-data text-muted mt-2 leading-relaxed">
                {description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* ==========================================
    DYNAMIC POLICY FLOW
========================================== */}

      {config.steps?.length > 0 && (
        <section className="px-2.5 pt-2 pb-12 sm:px-6 lg:px-8 lg:pb-16">
          <div className="mx-auto max-w-7xl">
            {/* SECTION HEADING */}

            <div className="mb-8 text-center">
              <span className="text-ng-label inline-flex rounded-full border border-[var(--gold-deep)]/20 bg-[#FFF9EF] px-3 py-1.5 font-semibold tracking-wider text-[var(--gold-deep)] uppercase">
                {config.flowBadge}
              </span>

              <h2 className="section-heading mt-4">
                {config.flowTitle}{" "}
                <span className="hero-gradient-text">
                  {config.flowHighlight}
                </span>
              </h2>

              <p className="text-ng-body text-muted mx-auto mt-3 max-w-2xl leading-relaxed">
                {config.flowDescription}
              </p>
            </div>

            {/* POLICY FLOW CARDS */}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
              {config.steps.map(({ icon: Icon, title, description }, index) => (
                <article
                  key={title}
                  className="border-primary/10 rounded-[20px] border bg-[#F8FAFC] p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex size-9 items-center justify-center rounded-full bg-[var(--gold-deep)] text-white">
                      <Icon size={18} strokeWidth={1.7} />
                    </span>
                  </div>

                  <h3 className="font-heading text-ng-body text-primary mt-4 leading-tight font-semibold">
                    {title}
                  </h3>

                  <p className="text-ng-data text-muted mt-2 leading-relaxed">
                    {description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ==========================================
          POLICY CONTENT
      ========================================== */}

      <section
        id="policy-content"
        className="scroll-mt-28 px-2.5 pb-12 sm:px-6 lg:px-8 lg:pb-16"
      >
        <div className="mx-auto grid max-w-7xl items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-7">
          {/* ==========================================
              LEFT: POLICY SECTION CARDS
          ========================================== */}

          <article className="order-2 min-w-0 space-y-4 lg:order-1">
            {sections.map((section, index) => (
              <section
                key={index}
                id={getSectionId(index)}
                aria-labelledby={`${getSectionId(index)}-heading`}
                className="border-primary/10 scroll-mt-32 rounded-[20px] border bg-white p-5 shadow-[0_4px_20px_rgba(21,46,77,0.025)] sm:p-7"
              >
                {/* SECTION TITLE */}

                <div className="mb-4 flex items-center gap-3">
                  <span className="text-ng-data flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--gold-deep)] font-sans font-bold text-white sm:size-10">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <h2
                    id={`${getSectionId(index)}-heading`}
                    className="font-heading text-primary text-lg leading-snug font-semibold sm:text-[22px]"
                  >
                    {getTitle(section.title)}
                  </h2>
                </div>

                {/* SECTION CONTENT */}

                <div className="space-y-3">
                  {section.paragraphs?.map((paragraph, paragraphIndex) => (
                    <p
                      key={paragraphIndex}
                      className="text-ng-body text-muted font-sans leading-[1.85]"
                    >
                      {paragraph}
                    </p>
                  ))}

                  {/* BULLET POINTS */}

                  {section.items?.length > 0 && (
                    <ul className="space-y-2">
                      {section.items.map((item, itemIndex) => (
                        <li
                          key={itemIndex}
                          className="border-primary/5 text-ng-body text-primary/85 flex items-start gap-3 rounded-xl border bg-[#F7F9FC] px-4 py-3 font-sans leading-relaxed"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-2 size-1.5 shrink-0 rounded-full bg-[var(--gold-deep)]"
                          />

                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* HIGHLIGHTED NOTE */}

                  {section.afterItems?.map((paragraph, paragraphIndex) => (
                    <p
                      key={paragraphIndex}
                      className="text-ng-body text-muted font-sans leading-[1.85]"
                    >
                      {paragraph}
                    </p>
                  ))}

                  {section.note && (
                    <div className="text-ng-body text-primary/85 rounded-xl border border-[var(--gold-deep)]/20 bg-[#FFF9EF] px-4 py-3.5 leading-relaxed">
                      {section.note}
                    </div>
                  )}
                </div>
              </section>
            ))}
          </article>

          {/* ==========================================
              RIGHT SIDEBAR
          ========================================== */}

          <aside className="order-1 min-w-0 space-y-4 lg:sticky lg:top-28 lg:order-2">
            {/* DESKTOP NAVIGATION */}

            <div className="border-primary/10 hidden overflow-hidden rounded-[20px] border bg-white lg:block">
              <div className="border-primary/10 flex items-center gap-2.5 border-b bg-[#F8FAFC] px-5 py-4">
                <FileText size={18} className="text-[var(--gold-deep)]" />

                <h3 className="font-heading text-primary text-base font-semibold">
                  Policy Sections
                </h3>
              </div>

              {navigation}
            </div>

            {/* MOBILE NAVIGATION */}

            <div className="border-primary/10 overflow-hidden rounded-[20px] border bg-white lg:hidden">
              <button
                type="button"
                onClick={() => setMobileNavOpen((previous) => !previous)}
                aria-expanded={mobileNavOpen}
                aria-controls="mobile-policy-navigation"
                className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left"
              >
                <span className="text-ng-data text-primary flex items-center gap-2.5 font-semibold">
                  <FileText size={18} className="text-[var(--gold-deep)]" />
                  Policy Sections
                </span>

                <ChevronDown
                  size={18}
                  className={`text-primary transition-transform duration-300 ${
                    mobileNavOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <div
                id="mobile-policy-navigation"
                hidden={!mobileNavOpen}
                className="border-primary/10 border-t"
              >
                {navigation}
              </div>
            </div>

            {/* QUICK FACTS */}

            <div className="border-primary/10 hidden rounded-[20px] border bg-[#F8FAFC] p-5 lg:block">
              <h3 className="font-heading text-primary text-base font-semibold">
                {config.factsTitle}
              </h3>

              <ul className="mt-4 space-y-3">
                {(config.quickFacts ?? config.features).map((feature) => (
                  <li
                    key={feature.title}
                    className="text-ng-data text-muted flex items-start gap-2.5 leading-relaxed"
                  >
                    <Check
                      size={15}
                      strokeWidth={2.5}
                      className="mt-1 shrink-0 text-[var(--gold-deep)]"
                    />

                    <span>{feature.description}</span>
                  </li>
                ))}
              </ul>

              <Link
                href="/shop"
                className="btn-hero-primary text-ng-data mt-5 flex min-h-11 w-full items-center justify-center gap-2 px-4"
              >
                Shop Products
                <ArrowUpRight size={15} />
              </Link>
            </div>

            {/* SUPPORT CARD */}

            <div className="border-primary/10 hidden rounded-[20px] border bg-white p-5 lg:block">
              <Headset
                size={24}
                strokeWidth={1.7}
                className="text-[var(--gold-deep)]"
              />

              <h3 className="font-heading text-primary mt-3 text-base font-semibold">
                Need Assistance?
              </h3>

              <p className="text-ng-data text-muted mt-2 leading-relaxed">
                Have questions about our policies? Our support team is available
                to assist you.
              </p>

              <Link
                href="/contact"
                className="border-primary/15 text-ng-data text-primary hover:bg-primary-soft mt-4 flex min-h-10 w-full items-center justify-center gap-2 rounded-full border font-semibold transition-colors"
              >
                Contact Support
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* ==========================================
          BOTTOM SUPPORT BANNER
      ========================================== */}

      <section className="px-2.5 pb-12 sm:px-6 lg:px-8 lg:pb-16">
        <div className="relative isolate mx-auto max-w-7xl overflow-hidden rounded-[26px] border border-[var(--gold-deep)]/20 bg-[linear-gradient(115deg,#F1F6FA_0%,#FFFFFF_55%,#FFF7E8_100%)] p-6 sm:p-9 lg:p-12">
          <div className="relative max-w-3xl">
            <span className="text-ng-label inline-flex items-center gap-2 rounded-full border border-[var(--gold-deep)]/20 bg-white/80 px-3 py-1.5 font-semibold tracking-wider text-[var(--gold-deep)] uppercase">
              <Mail size={14} />
              Voltera Sciences Support
            </span>

            <h2 className="font-heading text-primary mt-4 text-[clamp(26px,4vw,40px)] leading-tight font-semibold tracking-tight">
              {config.ctaTitle}{" "}
              <span className="text-[var(--gold-deep)]">
                {config.ctaHighlight}
              </span>
            </h2>

            <p className="text-ng-body text-muted mt-3 max-w-xl leading-relaxed">
              {config.ctaDescription}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/contact"
                className="btn-hero-primary inline-flex items-center gap-2 px-5 py-3"
              >
                Contact Support
                <ArrowUpRight size={16} />
              </Link>

              {getPolicyType(title) !== "refund" && (
                <Link
                  href="/refund-policy"
                  className="border-primary/15 text-ng-data text-primary hover:bg-primary-soft rounded-full border bg-white px-5 py-3 font-semibold transition-colors"
                >
                  Refund & Return Policy
                </Link>
              )}

              <Link
                href="/shop"
                className="border-primary/15 text-ng-data text-primary hover:bg-primary-soft rounded-full border bg-white px-5 py-3 font-semibold transition-colors"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
