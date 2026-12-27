import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, ChevronRight, FileCheck2 } from "lucide-react";
import { purityText } from "@/lib/coa-page";

const strengthOf = (variant) => (variant.label && variant.label !== "Standard" ? variant.label : "");

/** "2026-07-02" -> "July 2, 2026"; anything else is shown as it was filed. */
function dateText(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return value;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
}

/*
 * A certificate's own page. Every value is the one filed in WooCommerce's COA
 * Manager; one that was not filed is left out.
 */
export default function CertificatePage({ item, others }) {
  const { product, variant, record } = item;
  const purity = purityText(record.purity);
  const rows = [
    ["Batch number", record.lot],
    ["Strength", strengthOf(variant)],
    ["Labeled amount", record.labeled],
    ["Measured amount", record.actual],
    ["Test date", dateText(record.testDate)],
    ["Laboratory", record.laboratory],
  ].filter(([, value]) => value);

  return (
    <main className="bg-primary-soft/60 min-h-screen">
      <div className="page-shell pt-24 pb-16 sm:pt-28 lg:pt-36 lg:pb-24">
        <nav
          aria-label="Breadcrumb"
          className="text-ng-data text-muted mb-5 flex flex-wrap items-center gap-2 font-sans"
        >
          <Link href="/" className="transition-colors hover:text-[var(--gold-deep)]">
            Home
          </Link>
          <ChevronRight size={13} strokeWidth={1.8} aria-hidden="true" />
          <Link href="/coa" className="transition-colors hover:text-[var(--gold-deep)]">
            COA
          </Link>
          <ChevronRight size={13} strokeWidth={1.8} aria-hidden="true" />
          <span aria-current="page" className="text-primary font-semibold">
            {product.name}
          </span>
        </nav>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8">
          {/* Phones do not show a PDF inside a page: there the button opens it. */}
          <div className="border-border order-2 hidden overflow-hidden rounded-[22px] border bg-white md:block lg:order-1">
            <iframe
              src={`${record.pdfUrl}#view=FitH`}
              title={`Certificate of analysis for ${product.name}, batch ${record.lot}`}
              className="block aspect-[1000/1294] w-full border-0"
            />
          </div>

          <section
            aria-labelledby="certificate-title"
            className="border-border order-1 overflow-hidden rounded-[22px] border bg-white lg:sticky lg:top-28 lg:order-2"
          >
            <header className="flex items-center gap-4 p-5 sm:p-6">
              {(variant.image || product.image) && (
                <Image
                  src={variant.image || product.image}
                  alt=""
                  width={80}
                  height={80}
                  className="size-20 shrink-0 rounded-2xl object-cover"
                />
              )}
              <div className="min-w-0">
                <h1
                  id="certificate-title"
                  className="font-heading text-primary text-[22px] leading-tight font-semibold tracking-[-0.025em] sm:text-[26px]"
                >
                  {product.name}
                </h1>
                <p className="text-muted text-ng-body mt-1 font-sans">Certificate of analysis</p>
              </div>
            </header>

            {purity && (
              <div className="bg-primary-soft mx-5 flex items-center gap-3 rounded-2xl px-5 py-4 sm:mx-6">
                <BadgeCheck size={30} strokeWidth={2} aria-hidden="true" className="shrink-0 text-emerald-700" />
                <p className="m-0 font-sans">
                  <strong className="text-primary block text-[28px] leading-none font-bold tabular-nums">
                    {purity}
                  </strong>
                  <span className="text-muted text-ng-data mt-1 block">reported purity</span>
                </p>
              </div>
            )}

            <dl className="divide-border m-0 mt-2 divide-y px-5 sm:px-6">
              {rows.map(([name, value]) => (
                <div key={name} className="text-ng-body flex justify-between gap-5 py-3.5 font-sans">
                  <dt className="text-muted shrink-0">{name}</dt>
                  <dd className="text-primary m-0 min-w-0 text-right font-semibold [overflow-wrap:anywhere]">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="border-border flex flex-col gap-3 border-t p-5 sm:flex-row sm:p-6">
              <a
                href={record.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary text-ng-data h-12 shrink-0 sm:flex-1 gap-2 px-4 whitespace-nowrap"
              >
                <FileCheck2 size={17} aria-hidden="true" /> Open COA (PDF)
              </a>
              <Link
                href={`/products/${product.slug}`}
                className="border-primary/20 text-primary hover:bg-primary-soft text-ng-data inline-flex h-12 shrink-0 sm:flex-1 items-center justify-center gap-2 rounded-full border bg-white px-4 font-sans font-semibold whitespace-nowrap transition-colors"
              >
                View product <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>

            <p className="text-muted text-ng-data m-0 px-5 pb-5 font-sans leading-relaxed sm:px-6 sm:pb-6">
              For laboratory research use only.
            </p>
          </section>
        </div>

        {others.length > 0 && (
          <section className="mt-12" aria-labelledby="more-certificates">
            <h2
              id="more-certificates"
              className="font-heading text-primary mb-5 text-[22px] font-semibold tracking-[-0.025em] sm:text-[26px]"
            >
              More certificates for {product.name}
            </h2>
            <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
              {others.map(({ variant: strength, record: other }) => (
                <li key={other.slug}>
                  <Link
                    href={`/coa/${other.slug}`}
                    prefetch={false}
                    className="border-border hover:border-secondary/60 block h-full rounded-2xl border bg-white p-4 font-sans transition-colors"
                  >
                    <strong className="text-primary text-ng-body block">
                      {strengthOf(strength) || product.name}
                      {purityText(other.purity) && ` · ${purityText(other.purity)}`}
                    </strong>
                    <span className="text-muted text-ng-data mt-1 block [overflow-wrap:anywhere]">{other.lot}</span>
                    <span className="text-primary text-ng-data mt-3 block font-semibold underline underline-offset-4">
                      View COA
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
