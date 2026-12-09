"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, X } from "lucide-react";

/*
 * Members catalog popup — the frontend twin of WordPress's "Members Catalog
 * Popup" snippet. src/middleware.js sends a signed-out visitor who opens the
 * shop, a product, the cart, checkout or the COA library to
 * "/?catalog=locked&return_to=<page>"; this asks them to sign in or create a
 * free account, then returns them to that page.
 */

const FEATURES = [
  ["Complete Collection", "Access all available research products."],
  ["Detailed Information", "Review product and research documentation."],
  ["Quick & Free Access", "Registration only takes a moment."],
];

function safePath(value) {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";
  if (value.startsWith("//") || value.startsWith("/\\") || /[\r\n]/.test(value)) return "/";
  return value;
}

function Popup() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const locked = pathname === "/" && params.get("catalog") === "locked";
  const returnTo = safePath(params.get("return_to"));
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(locked), [locked]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event) => event.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function close() {
    setOpen(false);
    router.replace("/", { scroll: false });
  }

  if (!open) return null;

  const from = encodeURIComponent(returnTo);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close popup"
        onClick={close}
        className="absolute inset-0 bg-[#040d20]/70 backdrop-blur-sm"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="members-catalog-title"
        className="relative w-full max-w-[460px] overflow-hidden rounded-[22px] border border-[#ca972b]/40 bg-[linear-gradient(150deg,#14284c,#0a172e_72%)] p-6 text-white shadow-[0_26px_65px_rgba(2,7,19,0.7)] sm:p-8"
      >
        <button
          type="button"
          onClick={close}
          aria-label="Close popup"
          className="absolute top-4 right-4 grid size-9 place-items-center rounded-full border border-white/15 text-white/80 transition-colors hover:bg-white/10"
        >
          <X size={18} aria-hidden="true" />
        </button>

        <p className="inline-flex items-center gap-2 rounded-full border border-[#ca972b]/50 bg-[#ca972b]/10 px-3 py-1.5 font-sans text-[11px] font-bold tracking-[0.14em] text-[#f1ca7d] uppercase">
          <span aria-hidden="true">◆</span>
          Voltera Member Access
        </p>

        <h2
          id="members-catalog-title"
          className="font-heading mt-5 text-[28px] leading-tight font-semibold tracking-[-0.03em] sm:text-[32px]"
        >
          Unlock Our <span className="text-[#f1ca7d]">Complete Catalog</span>
        </h2>

        <p className="mt-3 font-sans text-[15px] leading-relaxed text-slate-300">
          Additional research products are available exclusively to registered
          customers. Create a free account to access our complete collection.
        </p>

        <ul className="mt-6 space-y-3">
          {FEATURES.map(([title, text]) => (
            <li key={title} className="flex items-start gap-3">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[#ca972b]/15 text-[#f1ca7d]">
                <Check size={14} strokeWidth={3} aria-hidden="true" />
              </span>
              <span className="font-sans text-[14px] leading-snug">
                <strong className="block text-white">{title}</strong>
                <span className="text-slate-300">{text}</span>
              </span>
            </li>
          ))}
        </ul>

        <Link
          href={`/account?mode=register&from=${from}`}
          className="mt-7 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(105deg,#f4d896,#dca75a)] font-sans text-[15px] font-bold text-[#101c32] transition-opacity hover:opacity-90"
        >
          Create Free Account <span aria-hidden="true">→</span>
        </Link>

        <p className="mt-4 text-center font-sans text-[14px] text-slate-300">
          Already registered?{" "}
          <Link href={`/account?from=${from}`} className="font-semibold text-[#f1ca7d] underline underline-offset-4">
            Log in
          </Link>
        </p>

        <p className="mt-6 border-t border-white/10 pt-4 text-center font-sans text-[12px] text-slate-400">
          ◆ Research use only &nbsp;•&nbsp; Qualified researchers
        </p>
      </div>
    </div>
  );
}

export default function MembersCatalogPopup() {
  return (
    <Suspense fallback={null}>
      <Popup />
    </Suspense>
  );
}
