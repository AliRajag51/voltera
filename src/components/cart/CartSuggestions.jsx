"use client";

import Image from "next/image";
import { Plus } from "lucide-react";
import { useProducts } from "@/context/CatalogContext";
import { formatCartMoney, useCart } from "@/context/CartContext";

export default function CartSuggestions() {
  const { items, addItem } = useCart();
  const products = useProducts();
  const inCart = new Set(items.map((item) => item.slug));
  const suggestions = products
    .filter((product) => product.active !== false && !inCart.has(product.slug))
    .slice(0, 4);

  if (!suggestions.length)
    return (
      <p className="text-ng-data leading-relaxed text-[#8090a4]">
        Your selected research products will appear here.
      </p>
    );

  return (
    <div className="flex flex-col gap-2.5">
      {suggestions.map((product) => {
        const variant =
          product.variants?.[product.defaultVariant] || product.variants?.[0];
        if (!variant) return null;
        const available =
          variant.inStock !== false &&
          (variant.stock == null || variant.stock > 0);
        return (
          <article
            key={product.id}
            className="rounded-2xl border  border-[#e3ebf3] bg-white p-2.5"
          >
            <div className="flex items-center gap-2">
              <div className="relative size-12 shrink-0 rounded-xl">
                {product.image && (
                  <Image
                    src={product.image}
                    alt=""
                    fill
                    sizes="48px"
                    className="rounded-xl object-cover"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-ng-data font-bold text-[var(--navy)]">
                  {product.name}
                </p>
                <p className="text-ng-data text-[#7e91a9]">{variant.label}</p>
                <p className="mt-0.5 text-ng-data font-semibold text-[var(--navy)]">
                  {formatCartMoney(variant.price)}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={!available}
              onClick={() => addItem(product, variant, 1).catch(() => {})}
              className="group border-secondary/30 hover:border-secondary relative mt-2 flex h-10 w-full items-center justify-center gap-2 overflow-hidden rounded-full border bg-[linear-gradient(135deg,var(--navy-soft)_0%,var(--navy)_60%,var(--navy-deep)_100%)] px-4 font-sans text-ng-data font-bold whitespace-nowrap text-white shadow-[0_6px_18px_rgba(1,17,59,0.15)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_10px_25px_rgba(1,17,59,0.25)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 sm:h-8"
            >
              <span className="bg-primary-dark absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-disabled:opacity-0" />

              <span className="relative z-10">
                {available ? "Add to Cart" : "Unavailable"}
              </span>
            </button>
          </article>
        );
      })}
    </div>
  );
}
