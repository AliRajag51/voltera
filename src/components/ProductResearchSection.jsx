"use client";

import { useEffect, useState } from "react";
import { categoryLabel } from "@/lib/product-form";
import { ACCESSORY_DETAILS, isAccessory } from "@/lib/accessory";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  FileCheck2,
  FileText,
  FlaskConical,
  Package,
  ShieldCheck,
} from "lucide-react";

const tabs = [
  { id: "record", label: "Product Record" },
  { id: "storage", label: "Storage & Handling" },
  { id: "documentation", label: "Documentation" },
];

function DetailRow({ label, value }) {
  if (
    value == null ||
    String(value).trim() === "" ||
    ["not provided", "not specified", "—"].includes(
      String(value).trim().toLowerCase(),
    )
  ) {
    return null;
  }

  return (
    <div className="border-primary/10 flex items-start justify-between gap-4 border-b py-3.5 last:border-b-0">
      <dt className="text-muted text-ng-label shrink-0 font-sans font-medium tracking-wide uppercase">
        {label}
      </dt>

      <dd className="text-primary text-ng-data max-w-[65%] text-right font-sans leading-5 font-semibold break-words">
        {value}
      </dd>
    </div>
  );
}

function Accordion({ title, children }) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className={`overflow-hidden rounded-[17px] border bg-white transition-colors duration-300 ${
        open
          ? "border-secondary/40"
          : "border-primary/10 hover:border-secondary/30"
      }`}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((previous) => !previous)}
        className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left"
      >
        <span className="font-heading text-primary text-ng-data">{title}</span>

        <span
          className={`flex size-7 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${
            open
              ? "bg-primary rotate-180 text-white"
              : "bg-primary-soft text-primary"
          }`}
        >
          <ChevronDown size={16} />
        </span>
      </button>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="border-primary/10 text-muted text-ng-data border-t px-5 py-5 font-sans leading-7">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

function TabContent({ activeTab, product, specificationRows }) {
  const normalizeLabel = (label) => label.trim().toLowerCase();

  const specifications = Object.fromEntries(
    specificationRows.map((row) => [normalizeLabel(row.label), row.value]),
  );

  const excludedFields = new Set([
    "product",
    "product name",
    "category",
    "form",
    "container",
    "intended use",
    "storage",
    "batch",
    "batch number",
    "lot",
    "lot number",
    "laboratory",
    "method",
    "reconstitution",
  ]);

  const recordRows = specificationRows.filter(
    (row) => !excludedFields.has(normalizeLabel(row.label)),
  );

  // ==========================================
  // PRODUCT RECORD
  // ==========================================

  if (activeTab === "record") {
    return (
      <>
        <div className="mb-4 flex items-center gap-3">
          <div className="border-secondary/20 bg-secondary/10 text-secondary-dark flex size-11 shrink-0 items-center justify-center rounded-xl border">
            <FlaskConical size={21} />
          </div>

          <h3 className="font-heading text-primary text-[20px]">
            Product Record
          </h3>
        </div>

        <dl className="border-primary/10 border-t">
          <DetailRow label="Product" value={product.name} />

          <DetailRow label="Category" value={categoryLabel(product)} />

          {recordRows.map((row) => (
            <DetailRow key={row.label} label={row.label} value={row.value} />
          ))}
        </dl>
      </>
    );
  }

  // ==========================================
  // STORAGE & HANDLING
  // ==========================================

  if (activeTab === "storage") {
    return (
      <>
        <div className="mb-4 flex items-center gap-3">
          <div className="border-secondary/20 bg-secondary/10 text-secondary-dark flex size-11 shrink-0 items-center justify-center rounded-xl border">
            <Package size={21} />
          </div>

          <h3 className="font-heading text-primary text-[20px]">
            Storage & Handling
          </h3>
        </div>

        <dl className="border-primary/10 border-t">
          <DetailRow label="Form" value={specifications.form} />

          <DetailRow label="Container" value={specifications.container} />

          <DetailRow
            label="Intended Use"
            value={specifications["intended use"]}
          />

          <DetailRow
            label="Storage"
            value={
              product.specifications?.storage ||
              product.storage ||
              specifications.storage
            }
          />
        </dl>
      </>
    );
  }

  // ==========================================
  // DOCUMENTATION
  // ==========================================

  return (
    <>
      <div className="mb-4 flex items-center gap-3">
        <div className="border-secondary/20 bg-secondary/10 text-secondary-dark flex size-11 shrink-0 items-center justify-center rounded-xl border">
          <FileCheck2 size={21} />
        </div>

        <h3 className="font-heading text-primary text-[20px]">Documentation</h3>
      </div>

      <p className="text-muted text-ng-body font-sans leading-6">
        View available batch-specific certificates and analytical results in the
        certificate archive.
      </p>

      <a
        href="#certificate-archive"
        className="group text-primary text-ng-data mt-5 inline-flex items-center gap-2 font-sans font-semibold"
      >
        View Certificate Archive
        <ArrowUpRight
          size={16}
          className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      </a>
    </>
  );
}

function CertificateArchive({ product }) {
  // Only a real certificate from WooCommerce, never a placeholder file.
  const certificateUrl = product.coa;

  const certificates =
    Array.isArray(product.certificates) && product.certificates.length
      ? product.certificates
          .filter(
            (certificate) =>
              certificate?.pdfUrl || certificate?.url || certificate?.href,
          )
          .map((certificate, index) => ({
            id: certificate.id || index,
            lot:
              [certificate.variant, certificate.lot].filter(Boolean).join(" · ") ||
              "Not specified",
            date: certificate.testDate || certificate.date || "—",
            purity:
              certificate.purity != null ? String(certificate.purity) : "—",
            laboratory: certificate.laboratory || "—",
            // WooCommerce's COA Manager marks one per strength.
            current: certificate.latest === true,
            url: certificate.pdfUrl || certificate.url || certificate.href,
          }))
      : certificateUrl
        ? [
            {
              id: "default",
              lot:
                product.specifications?.lot ||
                product.lot ||
                "Product Certificate",
              date: "—",
              purity: "—",
              laboratory:
                product.specifications?.laboratory || product.laboratory || "—",
              url: certificateUrl,
            },
          ]
        : [];

  return (
    <section
      id="certificate-archive"
      aria-labelledby="certificate-archive-title"
      className="border-primary/10 min-w-0 scroll-mt-28 overflow-hidden rounded-[22px] border bg-[linear-gradient(145deg,#FFFFFF_0%,#F7F9FD_100%)]"
    >
      <header className="flex flex-wrap items-start justify-between gap-4 px-5 pt-6 pb-5 sm:px-6">
        <div>
          <h2
            id="certificate-archive-title"
            className="font-heading text-primary mt-2 text-[19px] leading-tight sm:text-[22px]"
          >
            Certificates of Analysis
          </h2>

          <p className="text-muted text-ng-data mt-2 font-sans">
            {product.name}
          </p>
        </div>

        <span className="bg-primary text-accent-light text-ng-data inline-flex shrink-0 items-center rounded-full px-3 py-2 font-sans font-bold">
          {certificates.length} FILED
        </span>
      </header>

      <div className="px-3 pb-4 sm:px-5 sm:pb-5">
        <div className="border-primary/10 overflow-hidden rounded-[15px] border bg-white">
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left">
              <thead>
                <tr className="bg-primary-soft">
                  <th className="text-primary text-ng-label px-4 py-4 font-sans font-bold tracking-[0.1em] uppercase">
                    Lot
                  </th>

                  <th className="text-primary text-ng-label px-3 py-4 font-sans font-bold tracking-[0.1em] uppercase">
                    Assayed
                  </th>

                  <th className="text-primary text-ng-label px-3 py-4 font-sans font-bold tracking-[0.1em] uppercase">
                    Purity
                  </th>

                  <th className="text-primary text-ng-label px-3 py-4 font-sans font-bold tracking-[0.1em] uppercase">
                    Laboratory
                  </th>

                  <th className="text-primary text-ng-label px-4 py-4 text-right font-sans font-bold tracking-[0.1em] uppercase">
                    File
                  </th>
                </tr>
              </thead>

              <tbody>
                {certificates.length ? (
                  certificates.map((certificate) => (
                    <tr
                      key={certificate.id}
                      className="border-primary/10 border-t transition-colors duration-200 hover:bg-[#FAFBFE]"
                    >
                      <td className="px-4 py-4">
                        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                          <span className="text-primary text-ng-data font-sans font-semibold">
                            {certificate.lot}
                          </span>
                          {certificate.current && (
                            <span className="inline-flex items-center rounded-full border border-[#D8B46A]/60 bg-[#FFF3D6] px-2.5 py-1 font-sans text-[11px] leading-none font-bold tracking-wide whitespace-nowrap text-[#8A6418]">
                              Current Batch
                            </span>
                          )}
                        </span>
                      </td>

                      <td className="text-muted text-ng-data px-3 py-4 font-sans">
                        {certificate.date}
                      </td>

                      <td className="text-secondary-dark text-ng-data px-3 py-4 font-sans font-bold">
                        {certificate.purity}
                      </td>

                      <td className="text-muted text-ng-data px-3 py-4 font-sans">
                        {certificate.laboratory}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <a
                          href={certificate.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="navy-cta text-ng-data inline-flex items-center justify-center gap-2 rounded-full px-3 py-2 font-sans font-semibold whitespace-nowrap text-white transition-all duration-300"
                        >
                          View
                          <ArrowUpRight size={14} />
                        </a>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center">
                      <FileText
                        size={27}
                        className="text-secondary-dark mx-auto"
                      />

                      <p className="text-muted text-ng-data mt-3 font-sans">
                        COA not available for this product.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <footer className="border-primary/10 flex items-start gap-3 border-t bg-white/70 px-5 py-4 sm:px-6">
        <ShieldCheck
          size={18}
          className="text-secondary-dark mt-0.5 shrink-0"
        />

        <p className="text-muted text-ng-data font-sans leading-6">
          Review each certificate for its specific analytical information.
          Missing values are not presented as verified results.
        </p>
      </footer>
    </section>
  );
}

/** Research gear (the supply case): what it holds and its size, no COA or chemistry. */
function AccessoryDetails({ product }) {
  const details = ACCESSORY_DETAILS[product.slug];
  if (!details) return null;
  return (
    <section
      aria-label={`About the ${product.name}`}
      className="border-primary/10 rounded-[20px] border bg-white p-5 sm:p-7"
    >
      <div className="mb-5 flex items-center gap-3">
        <div className="border-secondary/20 bg-secondary/10 text-secondary-dark flex size-11 shrink-0 items-center justify-center rounded-xl border">
          <Package size={21} />
        </div>
        <h3 className="font-heading text-primary text-[20px]">{details.title}</h3>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {details.points.map(([title, text]) => (
          <li key={title} className="flex gap-3 rounded-2xl border border-[var(--hairline)] bg-[#F8FAFC] p-4">
            <span className="bg-primary mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-white">
              <Check size={14} strokeWidth={2.5} aria-hidden="true" />
            </span>
            <span className="min-w-0 font-sans">
              <strong className="text-primary block text-[15px] font-bold">{title}</strong>
              <span className="text-ng-data mt-0.5 block leading-snug text-[#4a5563]">{text}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="text-ng-data mt-5 flex items-start gap-2 font-semibold text-[#4a5563]">
        <ShieldCheck size={17} className="text-secondary-dark mt-0.5 shrink-0" aria-hidden="true" />
        For laboratory research use only. USA shipping only.
      </p>
    </section>
  );
}

export default function ProductResearchSection({
  product,
  specificationRows = [],
}) {
  const [activeTab, setActiveTab] = useState("record");

  // Every product opens on its Product Record, including client-side navigation.
  useEffect(() => {
    setActiveTab("record");
  }, [product.slug]);

  if (isAccessory(product)) return <AccessoryDetails product={product} />;

  return (
    <section
      aria-label={`${product.name} research and documentation`}
      className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-8"
    >
      <div className="min-w-0">
        <div
          role="tablist"
          aria-label="Product information"
          className="mb-5 flex flex-wrap gap-2"
        >
          {tabs.map((tab) => {
            const selected = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`research-tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`research-panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`text-ng-data rounded-full border px-4 py-3 font-sans font-bold whitespace-nowrap transition-all duration-300 sm:px-5 ${
                  selected
                    ? "border-primary bg-primary text-white shadow-[0_6px_18px_rgba(1,17,59,0.12)]"
                    : "border-primary/15 text-primary hover:border-secondary bg-white hover:bg-[#FFF9EF]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          id={`research-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`research-tab-${activeTab}`}
          tabIndex={0}
          className="border-primary/10 min-w-0 rounded-[20px] border bg-white p-5 sm:p-7"
        >
          <TabContent
            activeTab={activeTab}
            product={product}
            specificationRows={specificationRows}
          />
        </div>

        <div className="mt-4">
          <Accordion title="Research Use & Safety">
            <div className="flex items-start gap-3">
              <ShieldCheck
                size={19}
                className="text-secondary-dark mt-1 shrink-0"
              />

              <p>
                For scientific and laboratory research only. Not intended for
                human or veterinary use, consumption, diagnostic or therapeutic
                purposes.
              </p>
            </div>
          </Accordion>
        </div>
      </div>

      <CertificateArchive product={product} />
    </section>
  );
}
