"use client";

import Image from "next/image";
import Link from "next/link";
import { LoaderCircle, Minus, Plus, Trash2 } from "lucide-react";
import { formatCartMoney, useCart } from "@/context/CartContext";
import DailyDropBadge from "@/components/DailyDropBadge";
import LimitedSupplyBadge from "@/components/LimitedSupplyBadge";
import { GiftLineControls } from "./GiftLadder";

export default function CartLineItem({ item, onNavigate }) {
  const { updateQuantity, removeItem } = useCart();
  const canIncrease = item.maxStock == null || item.quantity < item.maxStock;
  return (
    <article
      aria-busy={item.removing || undefined}
      inert={item.removing}
      className={`flex gap-3 border-b border-[#e5edf5] py-4 transition-opacity last:border-b-0 ${
        item.removing ? "opacity-50" : ""
      }`}
    >
      <Link
        href={`/products/${item.slug}`}
        onClick={onNavigate}
        className="relative size-[83px] shrink-0 overflow-hidden rounded-2xl border border-gray-200 bg-[#edf5fd] sm:size-[96px]"
        aria-label={`View ${item.name}`}
      >
        {item.image && (
          <Image
            src={item.image}
            alt={item.name}
            fill
            sizes="96px"
            className="object-cover"
          />
        )}
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={`/products/${item.slug}`}
              onClick={onNavigate}
              className="font-heading text-ng-body font-bold text-[var(--navy)] hover:text-[#347ec8]"
            >
              {item.name}
            </Link>
            <p className="mt-1 text-ng-data text-[#788aa0]">{item.variantLabel}</p>
            {item.dailyDrop && <DailyDropBadge className="mt-1.5" />}
            {!item.gift && !item.autoFree && <LimitedSupplyBadge slug={item.slug} className="mt-1.5" />}
          </div>
          {/* WooCommerce's line total: it already reflects BOGO and sale prices. */}
          <span className="flex shrink-0 flex-col items-end text-ng-data font-bold text-[var(--navy)]">
            {!item.pending && item.wasTotal != null && (
              <s className="text-[11px] font-medium text-[#788aa0]">
                {formatCartMoney(item.wasTotal)}
              </s>
            )}
            {item.pending ? (
              <span className="text-[12px] font-semibold text-[#788aa0]">
                {(item.removing || String(item.key).startsWith("pending-")) && (
                  <LoaderCircle
                    size={13}
                    aria-hidden="true"
                    className="mr-1 inline animate-spin motion-reduce:animate-none"
                  />
                )}
                {item.removing ? "Removing…" : String(item.key).startsWith("pending-") ? "Adding…" : "Updating…"}
              </span>
            ) : item.free ? (
              <span className="rounded-full bg-[#FFF3D6] px-2 py-0.5 text-[11px] font-bold tracking-wide text-[#8A6418]">
                FREE
              </span>
            ) : (
              formatCartMoney(item.lineTotal)
            )}
          </span>
        </div>
        {item.giftTier ? (
          <div className="mt-3">
            <GiftLineControls item={item} />
          </div>
        ) : item.gift || item.autoFree ? (
          <div className="mt-3">
            <span className="text-ng-data inline-flex h-9 items-center rounded-full bg-[#FFF3D6] px-3.5 font-semibold text-[#8A6418]">
              {item.gift ? "1 gift" : `${item.quantity} free with BOGO`}
            </span>
          </div>
        ) : (
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex h-9 items-center overflow-hidden rounded-full border border-[#dce7f1] bg-white">
            <button
              type="button"
              aria-label={`Decrease ${item.name} quantity`}
              onClick={() => updateQuantity(item.key, item.quantity - 1)}
              className="grid size-9 place-items-center text-[var(--navy)] hover:bg-[var(--ivory)]"
            >
              <Minus size={14} />
            </button>
            <span
              className="min-w-6 text-center text-ng-data font-semibold text-[var(--navy)]"
              aria-live="polite"
            >
              {item.quantity}
            </span>
            <button
              type="button"
              aria-label={`Increase ${item.name} quantity`}
              disabled={!canIncrease}
              onClick={() => updateQuantity(item.key, item.quantity + 1)}
              className="grid size-9 place-items-center text-[var(--navy)] hover:bg-[var(--ivory)] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <Plus size={14} />
            </button>
          </div>
          <button
            type="button"
            onClick={() => removeItem(item.key)}
            className="inline-flex items-center gap-1 text-ng-data text-[#8c9aac] underline-offset-2 hover:text-red-500 hover:underline"
          >
            <Trash2 size={13} /> Remove
          </button>
        </div>
        )}
      </div>
    </article>
  );
}
