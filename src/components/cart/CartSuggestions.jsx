"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useCatalog, useProducts } from "@/context/CatalogContext";
import BogoPrice from "@/components/BogoPrice";
import { formatCartMoney, useCart } from "@/context/CartContext";
import DailyDropBadge from "@/components/DailyDropBadge";
import { pickSuggestions } from "@/lib/cart-suggestions";

export default function CartSuggestions() {
  const { items, remaining, busy, addItem } = useCart();
  const products = useProducts();
  const { isBogo } = useCatalog();
  const [chosen, setChosen] = useState({ picks: [], reaches: false });

  // Chosen again whenever the cart or the amount left to free shipping changes,
  // once the new total is in.
  const inCart = items.map((item) => item.slug).join("|");
  const left = items.length ? remaining : 0;
  useEffect(() => {
    if (busy) return;
    setChosen(pickSuggestions(products, new Set(inCart.split("|")), left));
  }, [products, inCart, left, busy]);

  const { picks, reaches } = chosen;

  if (!picks.length)
    return (
      <p className="text-ng-data leading-relaxed text-[#8090a4]">
        Your selected research products will appear here.
      </p>
    );

  return (
    <div className="flex flex-col gap-2.5">
      {reaches && (
        <p className="text-ng-data m-0 px-1 leading-snug text-[#5d7088]">
          Add one of these to get free shipping.
        </p>
      )}
      {picks.map(({ product, variant }) => {
        const image = variant.image || product.image;
        return (
          <article
            key={product.id}
            className="rounded-2xl border  border-[#e3ebf3] bg-white p-2.5"
          >
            <div className="flex items-center gap-2">
              <div className="relative size-12 shrink-0 rounded-xl">
                {image && (
                  <Image
                    src={image}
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
                {variant.dailyDrop && <DailyDropBadge className="my-1" />}
                {isBogo(product, variant) ? (
                  <BogoPrice price={variant.price} size="sm" className="mt-0.5" />
                ) : (
                  <p className="mt-0.5 text-ng-data font-semibold text-[var(--navy)]">
                    {formatCartMoney(variant.price)}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => addItem(product, variant, 1).catch(() => {})}
              className="group border-secondary/30 hover:border-secondary relative mt-2 flex h-10 w-full items-center justify-center gap-2 overflow-hidden rounded-full border bg-[linear-gradient(135deg,var(--navy-soft)_0%,var(--navy)_60%,var(--navy-deep)_100%)] px-4 font-sans text-ng-data font-bold whitespace-nowrap text-white shadow-[0_6px_18px_rgba(1,17,59,0.15)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_10px_25px_rgba(1,17,59,0.25)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 sm:h-8"
            >
              <span className="bg-primary-dark absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-disabled:opacity-0" />

              <span className="relative z-10">Add to Cart</span>
            </button>
          </article>
        );
      })}
    </div>
  );
}
