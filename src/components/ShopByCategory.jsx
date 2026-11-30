import Link from "next/link";

import { SHOP_CATEGORIES } from "@/data/shop-categories";

// Home page shows the specific formats first and "Shop All" last.
const categories = [
  ...SHOP_CATEGORIES.filter((category) => category.slug !== "all"),
  ...SHOP_CATEGORIES.filter((category) => category.slug === "all").map(
    (category) => ({ ...category, label: "Shop All" }),
  ),
];

function CategoryCard({ category, index }) {
  const Icon = category.icon;

  return (
    <Link href={category.href} className="category-card group">
      {/* Decorative oversized icon, bottom-right */}
      <Icon aria-hidden="true" strokeWidth={0.9} className="category-card-watermark" />

      <div className="flex items-start justify-between">
        <span className="category-card-icon">
          <Icon aria-hidden="true" strokeWidth={1.6} className="size-6 sm:size-7" />
        </span>

        <span className="text-muted font-sans text-xs font-semibold tracking-[0.16em] tabular-nums">
          {String(index + 1).padStart(2, "0")}
        </span>
      </div>

      <div className="relative mt-auto pt-6 sm:pt-8">
        <h3 className="font-heading text-text text-[18px] leading-tight font-semibold tracking-[-0.02em] sm:text-[22px]">
          {category.label}
        </h3>
      </div>
    </Link>
  );
}

export default function ShopByCategory() {
  return (
    <section
      id="categories"
      aria-labelledby="categories-heading"
      className="category-band relative isolate overflow-hidden px-4 py-12 sm:px-6 md:py-16 lg:px-8"
    >
      <div className="relative mx-auto max-w-7xl">
        <header className="mb-5 md:mb-8 max-w-[700px] text-left">
          <h2 id="categories-heading" className="section-heading">
            Shop by <span className="hero-gradient-text inline-block">category.</span>
          </h2>
        </header>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-[15px] lg:grid-cols-4">
          {categories.map((category, index) => (
            <CategoryCard key={category.slug} category={category} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
