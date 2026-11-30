import Link from "next/link";
import { ChevronRight } from "lucide-react";

export default function PageHero({
  title,
  highlight,
  description,
  breadcrumb,
}) {
  return (
    <header className="relative isolate overflow-hidden border-b border-border page-hero-background pt-24 pb-8 sm:pt-28 lg:pt-36 lg:pb-12">

      <div className="page-shell relative">
        <div className="max-w-3xl">
          <nav
            aria-label="Breadcrumb"
            className="mb-2 flex flex-wrap items-center gap-2 font-sans text-ng-data text-muted lg:mb-4"
          >
            <Link
              href="/"
              className="transition-colors duration-300 hover:text-[var(--gold-deep)]"
            >
              Home
            </Link>

            <ChevronRight size={13} strokeWidth={1.8} aria-hidden="true" />

            <span aria-current="page" className="font-semibold text-primary">
              {breadcrumb || title}
            </span>
          </nav>


          <h1 className="font-heading text-[clamp(26px,6vw,34px)] leading-[1.12] font-semibold tracking-[-0.025em] text-primary lg:text-[clamp(42px,4vw,60px)]">
            {title}

            {highlight && (
              <>
                {" "}
                <span className="text-[var(--gold-deep)]">{highlight}</span>
              </>
            )}
          </h1>

          {description && (
            <p className="mt-4 max-w-[540px] font-sans text-ng-body leading-relaxed text-muted lg:text-[16px]">
              {description}
            </p>
          )}

        </div>
      </div>

    </header>
  );
}
