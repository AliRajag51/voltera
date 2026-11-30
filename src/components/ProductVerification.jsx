import Image from "next/image";
import { ArrowUpRight, Check, QrCode, Search, ShieldCheck } from "lucide-react";

const certificatePage = "/pngs/vials/rt10-coa-page-1.png";

const steps = ["Scan label", "Match lot", "Verified"];

const PURITY = 99.9;
const RING_RADIUS = 52;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

const checks = [
  { label: "Identity (HPLC)", value: "Confirmed" },
  { label: "Net peptide content", value: "10.56 mg" },
  { label: "Fentanyl screen", value: "Not detected" },
];

function PurityRing() {
  return (
    <div className="verify-ring">
      <svg viewBox="0 0 120 120" aria-hidden="true" className="size-full -rotate-90">
        <defs>
          <linearGradient id="verify-ring-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffecac" />
            <stop offset="55%" stopColor="#eac46e" />
            <stop offset="100%" stopColor="#ca8b30" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={RING_RADIUS} fill="none" stroke="rgb(255 255 255 / 12%)" strokeWidth="9" />
        <circle
          cx="60"
          cy="60"
          r={RING_RADIUS}
          fill="none"
          stroke="url(#verify-ring-gold)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={RING_LENGTH}
          strokeDashoffset={RING_LENGTH * (1 - PURITY / 100)}
          className="verify-ring-arc"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-heading text-[26px] leading-none font-semibold tracking-[-0.03em] text-white sm:text-[30px]">
          99.90<span className="text-[15px] text-[var(--gold-light)]">%</span>
        </span>
        <span className="mt-1 text-[10px] font-semibold tracking-[0.14em] text-white/60 uppercase">
          Purity
        </span>
      </div>
    </div>
  );
}

export default function ProductVerification() {
  return (
    <section
      id="product-verification"
      aria-labelledby="verification-heading"
      className="verify-band relative isolate overflow-hidden px-4 py-14 sm:px-6 lg:px-8 lg:py-20"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16">
        {/* Left: a live-style batch lookup console */}
        <div className="min-w-0">
          <h2 id="verification-heading" className="section-heading">
            Scan the vial.{" "}
            <span className="hero-gradient-text inline-block">
              Check the results.
            </span>
          </h2>

          <article className="verify-console mt-5 md:mt-8" aria-label="Sample batch verification for lot RT10-11032026">
            {/* Top bar */}
            <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
              <span className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-white/70 uppercase">
                <span className="verify-live-dot" aria-hidden="true" />
                Batch lookup
              </span>
              <span className="font-mono text-[11px] text-white/50">
                ILS Laboratories
              </span>
            </header>

            <div className="grid gap-5 p-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-6 sm:p-5">
              {/* Scanner */}
              <div className="flex items-center gap-4 sm:flex-col sm:items-start">
                <div className="verify-scanner" aria-hidden="true">
                  <QrCode size={46} strokeWidth={1.4} />
                  <span className="verify-scan-line" />
                  <span className="verify-corner verify-corner--tl" />
                  <span className="verify-corner verify-corner--tr" />
                  <span className="verify-corner verify-corner--bl" />
                  <span className="verify-corner verify-corner--br" />
                </div>

                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold tracking-[0.14em] text-white/50 uppercase">
                    Lot number
                  </span>
                  <span className="verify-lot mt-1 block font-mono text-[15px] text-white sm:text-base">
                    RT10-11032026
                  </span>
                </div>
              </div>

              {/* Steps + result */}
              <div className="min-w-0">
                <ol className="verify-stepper">
                  {steps.map((step, index) => (
                    <li key={step} className={index === steps.length - 1 ? "is-final" : ""}>
                      <span className="verify-stepper-dot">
                        <Check size={12} strokeWidth={3} aria-hidden="true" />
                      </span>
                      <span className="mt-1.5 block text-[10px] font-semibold tracking-[0.08em] text-white/70 uppercase sm:text-[11px]">
                        {step}
                      </span>
                    </li>
                  ))}
                </ol>

                <div className="mt-5 flex items-center gap-4 sm:gap-5">
                  <PurityRing />

                  <div className="min-w-0 flex-1">
                    <h3 className="font-heading flex items-center gap-2 text-[16px] font-medium text-white sm:text-lg">
                      Retatrutide 10 mg
                      <ShieldCheck size={17} className="shrink-0 text-[#6fd3a2]" aria-hidden="true" />
                    </h3>

                    <dl className="mt-2 space-y-1.5">
                      {checks.map(({ label, value }) => (
                        <div key={label} className="flex items-baseline justify-between gap-3 border-b border-dashed border-white/10 pb-1.5 text-[12px] sm:text-[13px]">
                          <dt className="text-white/60">{label}</dt>
                          <dd className="font-semibold text-white">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <footer className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3 text-[11px] text-white/50 sm:px-5">
              <span>Analysed November 10, 2026</span>
              <span className="verify-verified">
                <Check size={12} strokeWidth={3} aria-hidden="true" />
                Verified
              </span>
            </footer>
          </article>

          <form action="/coa" className="mt-5">
            <label
              htmlFor="verification-batch"
              className="text-text font-sans text-sm font-semibold"
            >
              Have a different lot?
            </label>
            <div className="verify-search mt-2">
              <Search
                aria-hidden="true"
                size={18}
                className="ml-3 shrink-0 text-[#9fb3c4]"
              />
              <input
                id="verification-batch"
                name="q"
                placeholder="Enter your batch number"
                className="min-w-0 flex-1 bg-transparent px-2 py-2 text-base outline-none"
              />
              <button type="submit" className="btn-primary h-11 shrink-0 gap-1.5 px-4 text-sm sm:px-5">
                Find report
                <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            </div>
          </form>
        </div>

        {/* Right: vial and certificate image */}
        <a
          href={certificatePage}
          aria-label="Open the full first page of the RT10-11032026 certificate"
          className="block rounded-xl focus-visible:outline-2"
        >
          <Image
            src="/pngs/vials/rt10-verification.png"
            width={950}
            height={1080}
            sizes="(min-width: 1024px) 550px, 95vw"
            alt="Voltera VLS-3RT vial beside a phone with an enlarged detail of its certificate of analysis"
            className="mx-auto h-auto w-full max-w-[550px]"
          />
        </a>
      </div>
    </section>
  );
}
