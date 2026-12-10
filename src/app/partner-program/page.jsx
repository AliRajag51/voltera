"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  ShieldCheck,
  Handshake,
  TrendingUp,
  FileCheck2,
  Megaphone,
  Users,
  Wallet,
  Gift,
  CalendarDays,
  UserRoundPlus,
  ClipboardList,
  LogIn,
  LayoutDashboard,
  Percent,
  Info,
} from "lucide-react";

const links = {
  register: "https://volterasciences.com/affiliate-registration",
  login: "https://volterasciences.com/affiliate-login",
  dashboard: "https://volterasciences.com/affiliate-area",
  account: "https://volterasciences.com/my-account",
};

const partnership = [
  {
    icon: TrendingUp,
    title: "Benefits & Earnings",
    items: [
      "20% commission on the net value of approved referral sales.",
      "A 10% discount code you can share with your audience.",
      "Free sample opportunities for selected, approved affiliates.",
      "Personal discount codes and wholesale opportunities where eligible.",
    ],
  },
  {
    icon: ShieldCheck,
    title: "Program Standards",
    items: [
      "Coupon and discount-code websites are not permitted.",
      "Paid brand bidding using “Voltera Sciences” is not permitted.",
      "Self-referrals and retroactive coupon requests do not qualify.",
      "All content must remain professional and research-use-only.",
    ],
  },
];

const promotion = [
  {
    icon: FileCheck2,
    title: "Content Marketing",
    description:
      "Create educational articles, videos, guides, graphics, and product-focused content featuring your affiliate link.",
  },
  {
    icon: Megaphone,
    title: "Social Promotion",
    description:
      "Share professional brand and product-awareness content across the social channels that best match your audience.",
  },
  {
    icon: ShieldCheck,
    title: "Responsible Messaging",
    description:
      "Never promote products for human or animal consumption. Products are strictly for research, laboratory, and analytical use.",
  },
  {
    icon: Users,
    title: "Audience Alignment",
    description:
      "Tailor your promotion to your niche while keeping every message accurate, compliant, and research-focused.",
  },
];

const payouts = [
  {
    icon: Wallet,
    title: "Cash",
    description:
      "Receive your commissions directly to your bank account (US accounts). Clean, simple, no strings.",
  },
  {
    icon: Gift,
    title: "Store Credit",
    description:
      "Take your earnings as Voltera Sciences store credit and receive a 20% bonus on top. $100 earned becomes $120 to spend on any product.",
    badge: "20% Bonus",
  },
  {
    icon: CalendarDays,
    title: "Get Paid",
    description:
      "Commissions are paid once a month, between the 1st and 7th. Choose cash, store credit, or a combination of both.",
  },
];

const steps = [
  {
    icon: UserRoundPlus,
    label: "Account",
    title: "Create a Website Account",
    description:
      "Register a regular Voltera Sciences customer account and make sure you are logged in before starting your application.",
    action: "Create Account",
    href: links.account,
  },
  {
    icon: ClipboardList,
    label: "Application",
    title: "Submit Your Application",
    description:
      "Complete the affiliate registration form with accurate information about you, your audience, and your promotional channels.",
    action: "Apply Now",
    href: links.register,
  },
  {
    icon: FileCheck2,
    label: "Review",
    title: "Wait for Approval",
    description:
      "Our team will review your application. Affiliate access remains private until the application has been approved.",
    badge: "Approval Required",
  },
  {
    icon: LogIn,
    label: "Access",
    title: "Log In as an Affiliate",
    description:
      "After approval, use the dedicated affiliate login to access your affiliate profile securely.",
    action: "Affiliate Login",
    href: links.login,
  },
  {
    icon: LayoutDashboard,
    label: "Dashboard",
    title: "Track Your Performance",
    description:
      "Generate referral links, monitor visits and conversions, and review eligible commissions from your dashboard.",
    action: "Open Dashboard",
    href: links.dashboard,
  },
];

function SectionHeading({ title, highlight, description }) {
  return (
    <div className="mx-auto mb-6 max-w-[720px] text-center md:mb-8">
      <h2 className="font-heading text-primary text-[clamp(24px,2.6vw,36px)] leading-[1.12] font-semibold tracking-[-0.025em]">
        {title}{" "}
        <span className="hero-gradient-text inline">{highlight}</span>
      </h2>

      {description && (
        <p className="text-muted text-ng-body mx-auto mt-2.5 max-w-[52ch]">
          {description}
        </p>
      )}
    </div>
  );
}

function PartnerHero() {
  const [referralSales, setReferralSales] = useState(0);

  const commission = referralSales * 0.2;

  const currency = (value) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2,
    }).format(value);

  return (
    <header className="relative isolate overflow-hidden border-b border-border page-hero-background pt-24 pb-6 text-primary lg:pt-28 lg:pb-8">
      <Handshake
        aria-hidden="true"
        strokeWidth={0.6}
        className="text-[var(--navy)]/[0.06] pointer-events-none absolute -right-12 -bottom-24 -z-10 size-96 rotate-[-15deg]"
      />

      <div className="page-shell relative grid items-center gap-5 lg:grid-cols-[1.2fr_0.8fr] lg:gap-10">
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-2 text-ng-data text-muted">
            <Link href="/" className="hover:text-primary">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="font-semibold text-primary">Partner Program</span>
          </nav>

          <h1 className="font-heading text-[clamp(1.75rem,3.3vw,2.75rem)] leading-[1.1] font-semibold tracking-tight text-primary">
            Build influence.
            <span className="hero-gradient-text block">Earn with Voltera Sciences.</span>
          </h1>

          <p className="mt-3 max-w-xl text-ng-body leading-relaxed text-muted">
            Partner with a research-focused brand built around quality,
            precision, and trust. Share Voltera Sciences with your audience and
            earn commission from approved referral sales.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <a
              href={links.register}
              className="hero-btn hero-btn-navy inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-[15px] font-bold sm:h-12 sm:px-7"
            >
              Register
              <ArrowUpRight size={18} />
            </a>

            <a
              href={links.login}
              className="hero-btn hero-btn-outline inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-[15px] font-bold sm:h-12 sm:px-7"
            >
              Login
              <LogIn size={17} />
            </a>

            <a
              href={links.dashboard}
              className="group text-primary inline-flex h-11 items-center gap-2 rounded px-2 text-[15px] font-semibold sm:h-12 transition-colors hover:text-[var(--navy-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--navy)]"
            >
              Affiliate Dashboard
              <ArrowUpRight
                size={17}
                className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </a>
          </div>

          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-border pt-3">
            {[
              "Simple application",
              "Private approval",
              "Transparent tracking",
            ].map((item) => (
              <li
                key={item}
                className="flex items-center gap-1.5 text-ng-data font-medium text-muted"
              >
                <CheckCircle2 size={17} className="shrink-0 text-[#3a8fd0]" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <aside
          aria-labelledby="program-overview"
          className="relative overflow-hidden rounded-[20px] border border-border bg-white p-4 shadow-sm sm:p-5"
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[3px] bg-linear-to-r from-[#3a8fd0] via-[var(--navy-soft)] to-[var(--navy)]"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="program-overview"
              className="font-heading text-lg font-semibold text-primary"
            >
              Program Overview
            </h2>

            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/25 bg-emerald-300/10 px-2.5 py-1 text-ng-data font-semibold text-emerald-800">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Open
            </span>
          </div>

          <div className="mt-2 flex items-center gap-3">
            <p className="hero-gradient-text font-heading text-[40px] leading-none font-semibold tracking-tight sm:text-[46px]">
              20<span className="text-[0.6em]">%</span>
            </p>

            <div>
              <p className="text-ng-body font-semibold text-primary sm:text-base">Referral commission</p>

              <p className="mt-1 text-ng-data leading-relaxed text-muted">
                On eligible, approved referral purchases.
              </p>
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-border bg-primary-soft p-3">
            <div className="flex items-center gap-2 text-ng-data font-semibold text-primary">
              <span className="text-primary flex size-7 items-center justify-center rounded-md bg-[#e3f1fc]">
                <Percent size={18} />
              </span>
              Earnings Calculator
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="referral-sales"
                className="text-ng-data font-medium text-muted"
              >
                Qualifying referral sales
              </label>

              <span className="rounded-md border border-border px-2 py-1 text-ng-data font-semibold text-primary tabular-nums">
                {currency(referralSales)}
              </span>
            </div>

            <input
              id="referral-sales"
              type="range"
              min={0}
              max={10000}
              step={100}
              value={referralSales}
              onChange={(event) => setReferralSales(Number(event.target.value))}
              className="mt-2 w-full cursor-pointer accent-[var(--navy)] [color-scheme:light] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--navy)]"
            />

            <div className="mt-1 flex justify-between text-ng-data font-medium text-muted">
              <span>$0</span>
              <span>$10,000</span>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
              <span className="text-ng-data font-medium text-muted">
                Estimated commission
              </span>

              <output
                htmlFor="referral-sales"
                aria-live="polite"
                className="hero-gradient-text font-heading text-xl font-semibold tabular-nums sm:text-2xl"
              >
                {currency(commission)}
              </output>
            </div>
          </div>

          <dl className="mt-3 grid grid-cols-2 divide-x divide-border">
            <div className="pr-4">
              <dt className="text-ng-data font-medium text-muted">Audience Offer</dt>

              <dd className="font-heading mt-0.5 text-base font-semibold text-primary">
                20% Off
              </dd>
            </div>

            <div className="pl-4">
              <dt className="text-ng-data font-medium text-muted">Commitment</dt>

              <dd className="font-heading mt-0.5 text-base font-semibold text-primary">
                No Contract
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </header>
  );
}

function PartnershipSection() {
  const [benefits, standards] = partnership;

  return (
    <section className="bg-white py-10 md:py-14">
      <div className="page-shell">
        <SectionHeading
          title="Built to reward"
          highlight="credible promotion."
          description="What you earn as a partner, and the standards that protect both our partners and the Voltera Sciences brand."
        />

        <div className="grid gap-3 md:grid-cols-2 md:gap-4">
          <article className="rounded-[18px] border border-border bg-white p-5 shadow-[0_14px_28px_-24px_rgba(21,46,77,0.5)] sm:p-6">
            <div className="flex items-center gap-3">
              <span className="text-primary grid size-10 place-items-center rounded-xl border border-[#cfe3f3] bg-[#e3f1fc]">
                <benefits.icon size={20} strokeWidth={1.8} />
              </span>
              <h3 className="font-heading text-primary text-lg font-semibold">
                {benefits.title}
              </h3>
            </div>

            <ul className="mt-4 grid gap-2.5">
              {benefits.items.map((item) => (
                <li key={item} className="text-ng-data flex items-start gap-2.5 text-[#33404d]">
                  <CheckCircle2 size={17} strokeWidth={2} className="mt-0.5 shrink-0 text-[#3a8fd0]" />
                  {item}
                </li>
              ))}
            </ul>
          </article>

          <article className="pidx relative isolate overflow-hidden rounded-[18px] p-5 text-white sm:p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl border border-white/15 bg-white/10 text-[#a9d3ef]">
                <standards.icon size={20} strokeWidth={1.8} />
              </span>
              <h3 className="font-heading text-lg font-semibold">
                {standards.title}
              </h3>
            </div>

            <ul className="mt-4 grid gap-2.5">
              {standards.items.map((item) => (
                <li key={item} className="text-ng-data flex items-start gap-2.5 text-white/90">
                  <ShieldCheck size={17} strokeWidth={2} className="mt-0.5 shrink-0 text-[#a9d3ef]" />
                  {item}
                </li>
              ))}
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}

function PromotionSection() {
  return (
    <section className="border-border border-y bg-[var(--mist-light)] py-10 md:py-14">
      <div className="page-shell">
        <SectionHeading
          title="Share the science."
          highlight="Strengthen the brand."
          description="Focus on product awareness, research-use applications and brand quality."
        />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {promotion.map(({ icon: Icon, title, description }) => (
            <article
              key={title}
              className="rounded-[16px] border border-border bg-white p-4 transition-colors duration-150 hover:border-[#b9c9d6] sm:p-5"
            >
              <div className="flex items-center gap-3">
                <span className="text-primary grid size-9 shrink-0 place-items-center rounded-lg bg-[#e3f1fc]">
                  <Icon size={18} strokeWidth={1.8} />
                </span>
                <h3 className="font-heading text-primary text-base leading-snug font-semibold">
                  {title}
                </h3>
              </div>

              <p className="text-ng-data text-muted mt-3">{description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function PayoutSection() {
  return (
    <section className="bg-white py-10 md:py-14">
      <div className="page-shell">
        <SectionHeading
          title="Get paid"
          highlight="your way."
          description="Cash, enhanced store credit, or a combination of both — paid monthly."
        />

        <div className="grid gap-3 md:grid-cols-3 md:gap-4">
          {payouts.map(({ icon: Icon, title, description, badge }) => {
            const featured = Boolean(badge);

            return (
              <article
                key={title}
                className={`relative rounded-[18px] p-5 sm:p-6 ${
                  featured
                    ? "pidx overflow-hidden text-white"
                    : "border border-border bg-white shadow-[0_14px_28px_-24px_rgba(21,46,77,0.5)]"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`grid size-10 place-items-center rounded-xl ${
                        featured
                          ? "border border-white/15 bg-white/10 text-[#a9d3ef]"
                          : "text-primary border border-[#cfe3f3] bg-[#e3f1fc]"
                      }`}
                    >
                      <Icon size={20} strokeWidth={1.8} />
                    </span>
                    <h3 className={`font-heading text-lg font-semibold ${featured ? "" : "text-primary"}`}>
                      {title}
                    </h3>
                  </div>

                  {badge && (
                    <span className="pack-chip text-ng-label inline-flex rounded-[999px] px-3 py-1 font-bold tracking-[0.12em] uppercase">
                      {badge}
                    </span>
                  )}
                </div>

                <p className={`text-ng-data mt-3 ${featured ? "text-white/90" : "text-muted"}`}>
                  {description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function GettingStarted() {
  return (
    <section className="pack-panel border-border border-t py-10 md:py-14">
      <div className="page-shell">
        <SectionHeading
          title="Your path to becoming"
          highlight="an affiliate."
          description="Create your customer account first, apply, and start promoting once your affiliate profile is approved."
        />

        <ol className="relative grid gap-2.5 lg:grid-cols-5 lg:gap-4">
          {/* Connector through the step numbers (desktop row, mobile rail) */}
          <span
            aria-hidden="true"
            className="absolute top-[26px] right-[10%] left-[10%] hidden h-px bg-[#b7d4ea] lg:block"
          />
          <span
            aria-hidden="true"
            className="absolute top-6 bottom-6 left-[19px] w-px bg-[#b7d4ea] lg:hidden"
          />

          {steps.map(({ label, title, description, action, href, badge }, index) => (
            <li
              key={title}
              className="relative flex gap-3 lg:flex-col lg:items-center lg:gap-0 lg:text-center"
            >
              <span className="font-heading relative z-10 grid size-10 shrink-0 place-items-center rounded-[999px] bg-[linear-gradient(160deg,#3a8fd0,var(--navy)_85%)] text-sm font-semibold text-white shadow-[0_8px_16px_-10px_rgba(21,46,77,0.7)] lg:size-[52px] lg:text-base">
                0{index + 1}
              </span>

              <article className="flex min-w-0 flex-1 flex-col rounded-[16px] border border-border bg-white p-4 lg:mt-4 lg:h-full lg:w-full lg:items-center lg:p-5">
                <p className="text-ng-label text-muted font-bold tracking-[0.16em] uppercase">
                  {label}
                </p>

                <h3 className="font-heading text-primary mt-1 text-base leading-snug font-semibold">
                  {title}
                </h3>

                <p className="text-ng-data text-muted mt-2 lg:flex-1">{description}</p>

                {href && (
                  <a
                    href={href}
                    className="hero-btn hero-btn-navy mt-3 inline-flex h-10 w-fit items-center gap-1.5 rounded-full px-4 text-[14px] font-bold"
                  >
                    {action}
                    <ArrowUpRight size={16} />
                  </a>
                )}

                {badge && (
                  <span className="text-primary text-ng-data mt-3 inline-flex h-10 w-fit items-center gap-1.5 rounded-full border border-[#cfe3f3] bg-[#e3f1fc] px-4 font-semibold">
                    <ShieldCheck size={16} />
                    {badge}
                  </span>
                )}
              </article>
            </li>
          ))}
        </ol>

        <p className="text-ng-data mt-5 flex items-start gap-2.5 rounded-[14px] border border-[#cfe3f3] bg-white px-4 py-3 text-[#33404d]">
          <Info size={18} className="text-primary mt-0.5 shrink-0" />
          <span>
            <strong className="text-primary font-semibold">Before you apply:</strong>{" "}
            create and log into your regular website account first. Dashboard
            access is available only after approval.
          </span>
        </p>
      </div>
    </section>
  );
}

function ApplySection() {
  return (
    <section className="bg-white py-10 md:py-14">
      <div className="page-shell">
        <div className="pidx relative isolate overflow-hidden rounded-[20px] px-5 py-9 text-center text-white sm:px-8 md:py-12">
          <p className="text-ng-label font-bold tracking-[0.16em] text-[#a9d3ef] uppercase">
            Ready to Begin?
          </p>
          <h2 className="font-heading mt-2 text-[clamp(24px,2.6vw,36px)] leading-[1.12] font-semibold tracking-[-0.025em]">
            Become a Voltera Sciences affiliate.
          </h2>
          <p className="text-ng-body mx-auto mt-2.5 max-w-[52ch] text-white/80">
            Apply today to join a selective network of research-focused partners.
          </p>
          <a
            href={links.register}
            className="pack-chip mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 text-[15px] font-bold"
          >
            Start Your Application
            <ArrowUpRight size={18} />
          </a>
        </div>

        <p className="text-ng-data text-muted mx-auto mt-5 max-w-[80ch] text-center">
          <strong className="text-primary font-semibold">Disclaimer:</strong>{" "}
          Affiliate program features, commission rates, bonuses, payout options,
          and other benefits are subject to change at Voltera Sciences’
          discretion.
        </p>
      </div>
    </section>
  );
}

export default function PartnerProgramPage() {
  return (
    <main className="bg-background min-h-screen">
      <PartnerHero />
      <PartnershipSection />
      <PromotionSection />
      <PayoutSection />
      <GettingStarted />
      <ApplySection />
    </main>
  );
}
