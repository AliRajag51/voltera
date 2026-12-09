"use client";

import Image from "next/image";
import Link from "next/link";
import { LayoutGrid, FlaskConical } from "lucide-react";

import { PRODUCT_FORMS } from "@/data/products";

const CATEGORY_IMAGES = {
  all: "vls-3rt",
  lyophilized: "5-amino-1mq",
  "complex-elixirs": "snap-8-ghk-serum",
  sprays: "na-semax-amidate",
  supplies: "bac-water",
};

export default function ShopCategories({
  products = [],
  category,
  onCategoryChange,
  // When set, each circle links out (e.g. from /sales into /shop) instead of
  // filtering in place.
  hrefFor,
}) {
  const categories = [
    {
      slug: "all",
      label: "All Compounds",
    },

    ...PRODUCT_FORMS,
  ];

  return (
    <div className="mb-6 border-b border-[#E2EDF2] pb-5 sm:mb-8">
      <h2 className="section-heading mb-6">
        The <span className="hero-gradient-text">Catalogue.</span>
      </h2>

      {/* CATEGORY ITEMS */}

      <div className="flex [scrollbar-width:thin] items-start gap-4 overflow-x-auto overscroll-x-contain pb-3 sm:gap-7 lg:gap-10">
        {categories.map(({ slug, label }) => {
          const selected = category === slug;

          const categoryProducts =
            slug === "all"
              ? products
              : products.filter((product) => product.form === slug);

          const representative =
            categoryProducts.find(
              (product) => product.slug === CATEGORY_IMAGES[slug],
            ) || categoryProducts.find((product) => product.image);

          const Tag = hrefFor ? Link : "button";
          const tagProps = hrefFor
            ? { href: hrefFor(slug) }
            : {
                type: "button",
                "aria-pressed": selected,
                onClick: () => onCategoryChange(slug),
              };

          return (
            <Tag
              key={slug}
              {...tagProps}
              className="group flex w-[90px] shrink-0 flex-col items-center text-center sm:w-[112px]"
            >
              {/* CIRCULAR CATEGORY IMAGE */}

              <div
                className={`relative rounded-full border-2 p-1 transition-all duration-300 ${
                  selected
                    ? "border-[var(--gold-deep)]"
                    : "group-hover:border-primary/20 border-transparent"
                }`}
              >
                <div className="relative size-[70px] overflow-hidden rounded-full bg-[var(--ivory)] sm:size-[88px]">
                  {representative?.image ? (
                    <Image
                      src={representative.image}
                      alt=""
                      fill
                      sizes="88px"
                      className="object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  ) : (
                    <div className="text-primary/40 flex h-full items-center justify-center">
                      {slug === "all" ? (
                        <LayoutGrid size={28} />
                      ) : (
                        <FlaskConical size={28} />
                      )}
                    </div>
                  )}
                </div>

                {/* PRODUCT COUNT */}

                <span
                  className={`absolute -top-0.5 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white px-1 text-[10px] leading-none font-bold text-white sm:h-6 sm:min-w-6 sm:text-[11px] ${
                    selected ? "bg-[var(--gold-deep)]" : "bg-primary"
                  }`}
                >
                  {categoryProducts.length}
                </span>
              </div>

              {/* CATEGORY LABEL */}

              <span
                className={`text-ng-data mt-2 leading-tight font-semibold transition-colors ${
                  selected
                    ? "text-[var(--gold-deep)]"
                    : "text-primary group-hover:text-[var(--gold-deep)]"
                }`}
              >
                {label}
              </span>
            </Tag>
          );
        })}
      </div>
    </div>
  );
}
