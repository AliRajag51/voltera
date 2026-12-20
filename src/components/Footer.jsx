import Link from "next/link";
import Image from "next/image";

import {
  ArrowUpRight,
  ArrowRight,
  ShieldAlert,
  FlaskConical,
  ShieldCheck,
  LockKeyhole,
} from "lucide-react";

import { Visa, Mastercard, Paypal } from "react-payment-logos/dist/flat";

const footerLinks = [
  {
    title: "Explore",
    links: [
      { label: "Shop All", href: "/shop" },
      { label: "COA", href: "/coa" },
      { label: "Partner Program", href: "/partner-program" },
      { label: "Track Order", href: "/track-order" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "FAQs", href: "/faqs" },
      { label: "Blog", href: "/blog" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Disclaimer", href: "/disclaimer" },
      { label: "Privacy Policy", href: "/privacy-policy" },
      { label: "Refund Policy", href: "/refund-policy" },
      { label: "Shipping Policy", href: "/shipping-policy" },
      { label: "Terms & Conditions", href: "/terms-and-conditions" },
    ],
  },
];

function FooterBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 footer-band"
    />
  );
}

function FooterNavigation() {
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 sm:gap-8">
      {footerLinks.map((column) => (
        <nav
          key={column.title}
          aria-label={`${column.title} footer navigation`}
          className="min-w-0"
        >
          <h3 className="font-heading text-[15px] text-white sm:text-[17px]">
            {column.title}
          </h3>

          <span className="bg-[var(--gold-light)] mt-3 block h-[2px] w-8 rounded-full" />

          <ul className="mt-6 space-y-4">
            {column.links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="group hover:text-[var(--gold-light)] inline-flex items-start gap-2 font-sans text-[12px] leading-[1.6] text-white/85 transition-colors duration-300 sm:text-sm"
                >
                  <ArrowRight
                    size={13}
                    className="text-[var(--gold-light)] mt-1 shrink-0 transition-transform duration-300 group-hover:translate-x-1"
                  />

                  <span>{link.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </div>
  );
}

function FooterPayments() {
  return (
    <div className="flex flex-col items-center gap-5 border-t border-white/10 py-7 md:flex-row md:justify-between">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-[var(--gold-light)]">
          <LockKeyhole size={20} strokeWidth={1.7} />
        </span>

        <div>
          <h3 className="font-heading text-[14px] text-white sm:text-[15px]">
            Secure Payment Options
          </h3>

          <p className="mt-1 font-sans text-[11px] text-white/85 sm:text-[12px]">
            Available payment methods are confirmed at checkout.
          </p>
        </div>
      </div>

      <div
        role="group"
        aria-label="Payment methods"
        className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 md:justify-end"
      >
        {[
          {
            name: "Zelle",
            logo: (
              <span className="font-sans text-[23px] font-black tracking-[-0.08em] text-[#6D1ED4]">
                Zelle
              </span>
            ),
          },
          {
            name: "Venmo",
            logo: (
              <span className="flex items-center gap-1 text-[#008CFF]">
                <span className="text-[20px] leading-none font-black italic">
                  V
                </span>

                <span className="font-sans text-[13px] font-extrabold tracking-tight italic">
                  venmo
                </span>
              </span>
            ),
          },
          {
            name: "Mastercard",
            logo: (
              <span className="flex flex-col items-center justify-center">
                <span className="relative block h-[23px] w-[38px]">
                  <span className="absolute top-0 left-0 size-[23px] rounded-full bg-[#EB001B]" />

                  <span className="absolute top-0 right-0 size-[23px] rounded-full bg-[#F79E1B] mix-blend-multiply" />
                </span>

                <span className="mt-0.5 text-[7px] leading-none font-bold tracking-tight text-[#252525]">
                  mastercard
                </span>
              </span>
            ),
          },
          {
            name: "Visa",
            logo: (
              <span className="font-sans text-[23px] leading-none font-black tracking-[-0.06em] text-[#1434CB] italic">
                VISA
              </span>
            ),
          },
          {
            name: "American Express",
            logo: (
              <span className="rounded-[4px] bg-[#006FCF] px-1.5 py-1.5 text-center font-sans text-[8px] leading-[1.05] font-black tracking-tight text-white">
                AMERICAN
                <br />
                EXPRESS
              </span>
            ),
          },
        ]
          .reverse()
          .map(({ name, logo }) => (
            <div
              key={name}
              role="img"
              aria-label={name}
              title={name}
              className="flex h-[40px] w-[61px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#b9c9d6] hover:shadow-[0_10px_18px_-12px_rgba(21,46,77,0.35)] motion-reduce:transform-none motion-reduce:transition-none sm:h-[46px] sm:w-[80px]"
            >
              {logo}
            </div>
          ))}
      </div>
    </div>
  );
}

export default function Footer() {
  return (
    <footer className="relative isolate w-full overflow-hidden text-white">
      <span aria-hidden="true" className="pidx-top-rule z-10" />
      <FooterBackground />

      <div className="relative z-10 mx-auto max-w-7xl px-4 pt-14 sm:px-6 sm:pt-16 lg:px-8 lg:pt-20">
        <div className="grid gap-12 pb-10 lg:grid-cols-[1.15fr_1.5fr] lg:gap-20">
          <div className="max-w-[390px]">
            <Link
              href="/"
              aria-label="Voltera Sciences homepage"
              className="inline-flex items-center"
            >
              <Image
                src="/assets-v/voltera-logo.png"
                alt="Voltera Sciences"
                width={430}
                height={340}
                className="h-auto w-[130px] object-contain sm:w-[150px]"
              />
            </Link>

            <p className="mt-6 max-w-[355px] font-sans text-[13px] leading-[1.9] text-white/85">
              Built for precision-driven research. Explore laboratory compounds
              with clear product information and accessible quality
              documentation.
            </p>
          </div>

          <FooterNavigation />
        </div>

        <section
          aria-labelledby="footer-disclaimer-heading"
          className="border-t border-white/10 py-7"
        >
          <div className="flex items-start gap-3 sm:gap-4">
            <span className="text-[var(--gold-light)] flex size-10 shrink-0 items-center justify-center">
              <ShieldAlert size={23} strokeWidth={1.6} />
            </span>

            <div>
              <h3
                id="footer-disclaimer-heading"
                className="font-heading text-[14px] text-white sm:text-[16px]"
              >
                Research Use Disclaimer
              </h3>

              <p className="mt-2 max-w-[1050px] font-sans text-[12px] leading-[1.85] text-white/85 sm:text-[13px]">
                All products offered by Voltera Sciences are intended strictly
                for laboratory and in-vitro research purposes. They are not
                intended for human or animal consumption, medical treatment,
                clinical administration, veterinary use, or diagnostic
                applications. These products have not been evaluated or approved
                by the United States Food and Drug Administration. Nothing
                offered or described here is intended to diagnose, treat, cure,
                mitigate, or prevent any disease or health condition.
              </p>
            </div>
          </div>
        </section>

        <FooterPayments />

        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 py-5 text-center sm:flex-row sm:text-left">
          <p className="font-sans text-[11px] leading-relaxed text-white/85 sm:text-[12px]">
            © {new Date().getFullYear()} Voltera Sciences. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-end sm:gap-4">
            <span className="text-[var(--gold-light)] inline-flex items-center gap-2 font-sans text-[11px] font-medium sm:text-[12px]">
              <FlaskConical size={16} strokeWidth={1.7} />
              Research Focused
            </span>

            <span aria-hidden="true" className="h-4 w-px bg-white/15" />

            <span className="text-[var(--gold-light)] inline-flex items-center gap-2 font-sans text-[11px] font-medium sm:text-[12px]">
              <ShieldCheck size={16} strokeWidth={1.7} />
              Quality Focused
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
