"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Droplet, Pencil, Trash2 } from "lucide-react";
import { formatCartMoney, useCart } from "@/context/CartContext";
import DailyDropBadge from "@/components/DailyDropBadge";

/*
 * A kit in the cart: its items, their free matches and its Bac Water, as one
 * block. Items cannot be changed one by one; the kit is edited or removed whole.
 */
export default function CartKit({ kit, onNavigate }) {
  const { removeKit, busy } = useCart();
  const [asking, setAsking] = useState(false);
  const keepRef = useRef(null);

  useEffect(() => {
    if (asking) keepRef.current?.focus();
  }, [asking]);

  const freeFor = (id) =>
    kit.matches
      .filter((match) => match.id === id)
      .reduce((sum, match) => sum + match.quantity, 0);

  const freeCount = kit.matches.reduce((sum, match) => sum + match.quantity, 0);
  const contents = [
    `${kit.size} items`,
    freeCount > 0 && `${freeCount} free`,
    kit.gift && "Reconstitution Water",
  ].filter(Boolean);

  return (
    <section
      aria-label={`Your Kit of ${kit.size} items`}
      aria-busy={kit.removing || undefined}
      inert={kit.removing}
      className={`overflow-hidden rounded-[20px] border border-[#D8B46A]/70 bg-[#FFFCF5] transition-opacity ${
        kit.removing ? "opacity-50" : ""
      }`}
    >
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[#D8B46A]/40 bg-[#FFF6E3] px-4 py-3.5">
        <div>
          <h3 className="font-heading text-primary m-0 text-[17px] leading-tight font-semibold tracking-[-0.02em]">
            Your Kit of {kit.size} items
          </h3>
          {contents.length > 1 && (
            <p className="m-0 mt-0.5 font-sans text-[13px] text-[#6b5a35]">
              {contents.join(" + ")}
            </p>
          )}
        </div>
        <span className="rounded-full bg-white px-3 py-1 font-sans text-[13px] font-bold whitespace-nowrap text-[#8A6418] tabular-nums">
          {kit.removing ? "Removing…" : `Kit savings: ${kit.percent}%`}
          {!kit.removing && kit.savings > 0 && ` (−${formatCartMoney(kit.savings)})`}
        </span>
      </header>

      <ul className="m-0 list-none px-4 py-1">
        {kit.lines.map((item) => {
          const free = freeFor(item.id);
          return (
            <li
              key={item.key}
              className="border-b border-[#D8B46A]/25 py-3 last:border-b-0"
            >
              <div className="flex gap-3">
                <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-white">
                  {item.image && (
                    <Image
                      src={item.image}
                      alt=""
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-heading text-primary m-0 min-w-0 text-[15px] leading-snug font-bold">
                      {item.name}
                    </p>
                    <span className="text-primary shrink-0 text-right font-sans text-[14px] font-bold tabular-nums">
                      {item.basePrice != null && (
                        <s className="text-muted mr-1.5 text-[12px] font-medium">
                          {formatCartMoney(item.basePrice * item.quantity)}
                        </s>
                      )}
                      {formatCartMoney(item.lineTotal)}
                    </span>
                  </div>
                  <p className="text-muted m-0 mt-0.5 font-sans text-[13px] tabular-nums">
                    {item.variantLabel && `${item.variantLabel} · `}Qty{" "}
                    {item.quantity}
                  </p>
                  {item.dailyDrop && <DailyDropBadge className="mt-1.5" />}
                </div>
              </div>

              {/* The free copies, listed like any other item. */}
              {free > 0 && (
                <div className="mt-2.5 flex items-center gap-3 rounded-xl bg-[#FFF3D6]/70 p-2">
                  <span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-white">
                    {item.image && (
                      <Image
                        src={item.image}
                        alt=""
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-primary m-0 font-sans text-[13px] leading-snug font-semibold">
                      {item.name}
                    </p>
                    <p className="m-0 mt-0.5 font-sans text-[12px] text-[#8A6418] tabular-nums">
                      {item.variantLabel && `${item.variantLabel} · `}Qty {free}{" "}
                      · Buy 1, get 1 free
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 font-sans text-[12px] font-bold text-[#8A6418]">
                    FREE
                  </span>
                </div>
              )}
            </li>
          );
        })}

        {/* The kit's free Bac Water, pictured like the other vials. */}
        {kit.gift && (
          <li className="flex items-center gap-3 py-3">
            <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white">
              {kit.gift.image ? (
                <Image
                  src={kit.gift.image}
                  alt=""
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              ) : (
                <Droplet
                  size={20}
                  aria-hidden="true"
                  className="text-[#8A6418]"
                />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-heading text-primary m-0 text-[15px] leading-snug font-bold">
                {kit.gift.name}
              </p>
              <p className="text-muted m-0 mt-0.5 font-sans text-[13px] tabular-nums">
                {kit.gift.variantLabel && `${kit.gift.variantLabel} · `}Qty{" "}
                {kit.gift.quantity}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-[#FFF3D6] px-2.5 py-0.5 font-sans text-[12px] font-bold text-[#8A6418]">
              FREE
            </span>
          </li>
        )}
      </ul>

      <footer className="border-t border-[#D8B46A]/40 px-4 py-3.5">
        <div className="text-primary flex items-baseline justify-between gap-3 font-sans text-[15px] font-bold">
          <span>Kit total</span>
          <span className="tabular-nums">{formatCartMoney(kit.total)}</span>
        </div>

        {asking ? (
          <div role="alertdialog" aria-label="Remove this kit" className="mt-3">
            <p className="text-primary m-0 font-sans text-[14px] font-medium">
              Remove this kit and everything in it?
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setAsking(false);
                  removeKit(kit.id);
                }}
                className="inline-flex h-10 items-center rounded-full bg-red-600 px-4 font-sans text-[13px] font-bold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
              >
                Remove kit
              </button>
              <button
                ref={keepRef}
                type="button"
                onClick={() => setAsking(false)}
                className="border-primary/20 text-primary hover:bg-primary/5 inline-flex h-10 items-center rounded-full border bg-white px-4 font-sans text-[13px] font-bold transition-colors"
              >
                Keep kit
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href={`/build-your-own-kit?edit=${encodeURIComponent(kit.id)}`}
              onClick={onNavigate}
              className="border-primary/20 text-primary hover:bg-primary/5 inline-flex h-10 items-center gap-1.5 rounded-full border bg-white px-4 font-sans text-[13px] font-bold transition-colors"
            >
              <Pencil size={14} aria-hidden="true" />
              Edit kit
            </Link>
            <button
              type="button"
              onClick={() => setAsking(true)}
              className="text-muted inline-flex h-10 items-center gap-1.5 rounded-full px-3 font-sans text-[13px] font-semibold transition-colors hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 size={14} aria-hidden="true" />
              Remove kit
            </button>
          </div>
        )}
      </footer>
    </section>
  );
}
