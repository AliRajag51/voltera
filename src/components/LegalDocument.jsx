"use client";

import { useState, useEffect } from "react";
import { ChevronDown, ShieldCheck } from "lucide-react";

const getSectionId = (index) => `legal-section-${index + 1}`;

const getTitle = (title = "") => title.replace(/^\d+[.)]\s*/, "");

export default function LegalDocument({
  title,
  description,
  sections = [],
  badge = "Legal Record",
}) {
  const [activeSection, setActiveSection] = useState(0);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const elements = sections
      .map((_, index) => document.getElementById(getSectionId(index)))
      .filter(Boolean);

    const handleScroll = () => {
      let current = 0;

      elements.forEach((element, index) => {
        if (element.getBoundingClientRect().top <= 160) {
          current = index;
        }
      });

      setActiveSection(current);
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [sections]);

  const navigation = (
    <nav aria-label="Document contents">
      {sections.map((section, index) => {
        const selected = activeSection === index;

        return (
          <a
            key={index}
            href={`#${getSectionId(index)}`}
            aria-current={selected ? "location" : undefined}
            onClick={() => {
              setActiveSection(index);
              setMobileNavOpen(false);
            }}
            className={`text-ng-data flex items-start gap-3 border-l-2 py-3 pr-2 pl-4 font-sans leading-relaxed transition-colors duration-200 ${
              selected
                ? "text-primary border-[var(--gold-deep)] bg-white/70 font-semibold"
                : "border-primary/10 text-muted hover:border-primary/30 hover:text-primary"
            }`}
          >
            <span className="text-ng-label shrink-0 font-mono font-semibold text-[var(--gold-deep)]">
              {String(index + 1).padStart(2, "0")}
            </span>

            <span>{getTitle(section.title)}</span>
          </a>
        );
      })}
    </nav>
  );

  return (
    <main className="page-hero-background min-h-screen">
      {/* ==========================================
          DOCUMENT HERO
      ========================================== */}

      <header className="px-4 pt-28 pb-10 sm:px-6 sm:pt-32 lg:px-8 lg:pt-36 lg:pb-14">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <span className="border-primary/15 text-ng-label inline-flex items-center gap-2 rounded-full border bg-white px-3 py-1.5 font-sans font-semibold tracking-[0.15em] text-[var(--gold-deep)] uppercase">
              <span className="size-1.5 rounded-full bg-[var(--gold-deep)]" />

              {badge}
            </span>

            <h1 className="font-heading text-primary mt-5 text-[clamp(32px,5vw,60px)] leading-[1.08] font-semibold tracking-[-0.04em]">
              {title}
            </h1>

            <span
              aria-hidden="true"
              className="mt-5 block h-[2px] w-12 rounded-full bg-[var(--gold-deep)]"
            />

            {description && (
              <p className="text-ng-body text-muted mt-5 max-w-xl font-sans leading-[1.85] sm:text-base">
                {description}
              </p>
            )}
          </div>
        </div>
      </header>

      {/* ==========================================
          DOCUMENT CONTENT
      ========================================== */}

      <section className="px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24">
        <div className="mx-auto grid max-w-7xl items-start gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10">
          {/* ==========================================
              LEFT: DOCUMENT NAVIGATION
          ========================================== */}

          <aside className="min-w-0 lg:sticky lg:top-28">
            {/* DESKTOP NAVIGATION */}

            <div className="hidden lg:block">
              <div className="border-primary/15 mb-4 flex items-center justify-between gap-3 border-b pb-4">
                <span className="text-ng-label text-muted font-sans font-bold tracking-[0.16em] uppercase">
                  Contents
                </span>

                <span className="text-ng-label text-muted font-mono font-semibold">
                  {String(activeSection + 1).padStart(2, "0")}
                  {" / "}
                  {String(sections.length).padStart(2, "0")}
                </span>
              </div>

              {navigation}
            </div>

            {/* MOBILE NAVIGATION */}

            <div className="border-primary/10 overflow-hidden rounded-2xl border bg-white lg:hidden">
              <button
                type="button"
                aria-expanded={mobileNavOpen}
                aria-controls="legal-mobile-navigation"
                onClick={() => setMobileNavOpen((previous) => !previous)}
                className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left"
              >
                <span className="text-ng-data text-primary font-sans font-semibold">
                  Contents
                </span>

                <div className="flex items-center gap-3">
                  <span className="text-ng-label text-muted font-mono">
                    {String(activeSection + 1).padStart(2, "0")}
                    {" / "}
                    {String(sections.length).padStart(2, "0")}
                  </span>

                  <ChevronDown
                    size={17}
                    className={`text-primary transition-transform duration-300 ${
                      mobileNavOpen ? "rotate-180" : ""
                    }`}
                  />
                </div>
              </button>

              <div
                id="legal-mobile-navigation"
                hidden={!mobileNavOpen}
                className="border-primary/10 border-t p-3"
              >
                {navigation}
              </div>
            </div>
          </aside>

          {/* ==========================================
              RIGHT: LEGAL DOCUMENT
          ========================================== */}

          <article className="border-primary/15 min-w-0 rounded-[24px] border bg-white px-5 py-2 shadow-[0_8px_30px_rgba(21,46,77,0.025)] sm:rounded-[28px] sm:px-8 lg:px-10">
            {sections.map((section, index) => (
              <section
                key={index}
                id={getSectionId(index)}
                aria-labelledby={`${getSectionId(index)}-heading`}
                className="scroll-mt-32 py-6"
              >
                {/* SECTION NUMBER & DIVIDER */}

                <div className="mb-4 flex items-center gap-4">
                  <span className="text-ng-label font-mono font-semibold tracking-wider text-[var(--gold-deep)]">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <span className="bg-primary/15 h-px flex-1" />
                </div>

                {/* SECTION TITLE */}

                <h2
                  id={`${getSectionId(index)}-heading`}
                  className="font-heading text-primary mb-5 text-lg leading-snug font-semibold tracking-tight sm:text-xl"
                >
                  {getTitle(section.title)}
                </h2>

                {/* SECTION CONTENT */}

                <div className="space-y-4">
                  {/* IMPORTANT NOTICE */}

                  {section.notice && (
                    <div className="border-primary/15 bg-primary-soft/60 rounded-[18px] border p-5 sm:p-6">
                      {section.noticeTitle && (
                        <div className="mb-3 flex items-center gap-2.5">
                          <ShieldCheck
                            size={17}
                            className="shrink-0 text-[var(--gold-deep)]"
                          />

                          <span className="text-ng-label font-sans font-bold tracking-widest text-[var(--gold-deep)] uppercase">
                            {section.noticeTitle}
                          </span>
                        </div>
                      )}

                      <p className="text-ng-body text-primary font-sans leading-[1.85] font-medium">
                        {section.notice}
                      </p>
                    </div>
                  )}

                  {/* PARAGRAPHS */}

                  {section.paragraphs?.map((paragraph, paragraphIndex) => (
                    <p
                      key={paragraphIndex}
                      className="text-ng-body text-muted font-sans leading-[1.9]"
                    >
                      {paragraph}
                    </p>
                  ))}

                  {/* BULLET POINTS */}

                  {section.items?.length > 0 && (
                    <ul className="space-y-3 pl-1">
                      {section.items.map((item, itemIndex) => (
                        <li
                          key={itemIndex}
                          className="text-ng-body text-muted flex items-start gap-3 font-sans leading-[1.85]"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-[10px] size-1.5 shrink-0 rounded-full bg-[var(--gold-deep)]"
                          />

                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* ADDITIONAL PARAGRAPHS */}

                  {section.afterItems?.map((paragraph, paragraphIndex) => (
                    <p
                      key={paragraphIndex}
                      className="text-ng-body text-muted font-sans leading-[1.9]"
                    >
                      {paragraph}
                    </p>
                  ))}

                  {/* OPTIONAL HIGHLIGHTED NOTE */}

                  {section.note && (
                    <div className="text-ng-body text-primary rounded-xl border border-[var(--gold-deep)]/20 bg-[#FFF9EF] px-4 py-4 font-sans leading-[1.85]">
                      {section.note}
                    </div>
                  )}
                </div>
              </section>
            ))}
          </article>
        </div>
      </section>
    </main>
  );
}
