import Link from "next/link";
import { ChevronRight } from "lucide-react";

export default function PageHero({
  title,
  highlight,
  description,
  breadcrumb,
}) {
  return (
    <header className="border-border page-hero-background relative isolate overflow-hidden border-b pt-24 pb-8 sm:pt-28 lg:pt-36 lg:pb-12">
      <div className="page-shell relative">
        <div className="max-w-3xl">
          <nav
            aria-label="Breadcrumb"
            className="text-ng-data text-muted mb-2 flex flex-wrap items-center gap-2 font-sans lg:mb-4"
          >
            <Link
              href="/"
              className="transition-colors duration-300 hover:text-[var(--gold-deep)]"
            >
              Home
            </Link>

            <ChevronRight size={13} strokeWidth={1.8} aria-hidden="true" />

            <span aria-current="page" className="text-primary font-semibold">
              {breadcrumb || title}
            </span>
          </nav>

          <h1 className="font-heading text-primary text-[clamp(26px,6vw,34px)] leading-[1.12] font-semibold tracking-[-0.025em] lg:text-[clamp(42px,4vw,60px)]">
            {title}

            {highlight && (
              <>
                {" "}
                <span className="text-[var(--gold-deep)]">{highlight}</span>
              </>
            )}
          </h1>

          {description && (
            <p className="text-ng-body text-muted mt-4 max-w-[540px] font-sans leading-relaxed lg:text-[16px]">
              {description}
            </p>
          )}
        </div>
      </div>
    </header>
  );
}
