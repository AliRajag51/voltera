import { Tag, ArrowUpRight } from "lucide-react";
import Link from "next/link";

export default function ActiveOffers({ promotions = [] }) {
  if (!promotions.length) return null;

  return (
    <section
      aria-labelledby="current-offers-heading"
      className="px-2.5 pt-12 sm:px-6 lg:px-10"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-6">
          <span className="text-primary text-ng-data font-semibold tracking-widest uppercase">
            More Ways to Save
          </span>

          <h2
            id="current-offers-heading"
            className="font-heading mt-2 text-3xl font-semibold tracking-[-0.04em] text-[var(--navy)] sm:text-4xl"
          >
            Current Offers
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {promotions.map((promotion) => (
            <article
              key={promotion.id}
              className="relative overflow-hidden rounded-[26px] border border-[#DCE8ED] bg-gradient-to-br from-white to-[#EDF7FA] p-6 sm:p-8"
            >
              <div className="text-primary border-primary/10 mb-5 flex size-11 items-center justify-center rounded-2xl border bg-white">
                <Tag size={21} />
              </div>

              <span className="text-primary text-ng-data font-semibold">
                {promotion.badge}
              </span>

              <h3 className="font-heading mt-2 text-2xl font-semibold tracking-tight text-[var(--navy)]">
                {promotion.title}
              </h3>

              <p className="text-muted text-ng-body mt-3 leading-relaxed">
                {promotion.description}
              </p>

              <Link
                href="#sale-products"
                className="text-primary text-ng-data mt-5 inline-flex items-center gap-2 font-semibold"
              >
                Explore Products
                <ArrowUpRight size={16} />
              </Link>

              {promotion.terms && (
                <p className="text-muted border-primary/10 mt-5 border-t pt-4 text-xs">
                  {promotion.terms}
                </p>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
