"use client";

import { ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";

export default function FloatingCart() {
  const { openCart, itemCount, hydrated } = useCart();

  const cartCount = hydrated ? itemCount : 0;

  return (
    <button
      type="button"
      onClick={openCart}
      aria-label={`Open shopping cart, ${cartCount} items`}
      title="View Cart"
      className="group border-white/30 from-primary-light via-accent to-primary shadow-primary/20 hover:border-white/60 hover:shadow-primary/30 fixed right-4 bottom-6 isolate z-40 flex size-13 items-center justify-center rounded-full border bg-linear-to-br text-white shadow-lg transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-105 hover:shadow-xl active:scale-95 sm:right-7 sm:bottom-7 sm:size-14"
    >
      <span
        aria-hidden="true"
        className="from-accent via-primary to-accent pointer-events-none absolute inset-0 -z-10 rounded-full bg-linear-to-br opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />

      <span
        aria-hidden="true"
        className="border-white/25 group-hover:border-white/55 pointer-events-none absolute inset-[4px] rounded-full border transition-colors duration-300"
      />

      <ShoppingBag
        size={22}
        strokeWidth={1.8}
        className="relative z-10 text-white transition-transform duration-300 group-hover:-translate-y-0.5"
      />

      {cartCount > 0 && (
        <span className="bg-white text-primary shadow-primary/20 absolute -top-1.5 -right-1.5 z-20 flex h-[23px] min-w-[23px] items-center justify-center rounded-full border-2 border-[var(--navy-soft)] px-1 font-sans text-[10px] font-extrabold shadow-md">
          {cartCount > 99 ? "99+" : cartCount}
        </span>
      )}
    </button>
  );
}
