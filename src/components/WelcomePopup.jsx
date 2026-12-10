"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { takeWelcome } from "@/lib/welcome";

/*
 * New-member welcome popup: the frontend twin of WordPress's "First Order
 * Welcome System" snippet. Shown once, right after a customer creates an
 * account here, and never before the researcher gate has been passed.
 * WordPress alone decides whether the code applies to an order.
 */

const CODE = "VOLTERA15";

export default function WelcomePopup() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const closeRef = useRef(null);

  useEffect(() => {
    const show = () => {
      if (takeWelcome()) setOpen(true);
    };

    if (document.documentElement.getAttribute("data-researcher") === "ok") {
      show();
      return;
    }
    window.addEventListener("researcher-gate:accepted", show);
    return () => window.removeEventListener("researcher-gate:accepted", show);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(id);
  }, [copied]);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(CODE);
      setCopied(true);
    } catch {
      /* Clipboard blocked: the code stays on screen to be typed. */
    }
  }

  if (!open) return null;

  const close = () => setOpen(false);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close welcome popup"
        tabIndex={-1}
        onClick={close}
        className="absolute inset-0 bg-[#040d20]/80 backdrop-blur-sm"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        className="relative max-h-[92dvh] w-full max-w-[520px] overflow-y-auto rounded-[22px] border border-[#ca972b]/60 bg-[radial-gradient(circle_at_50%_0%,rgba(35,65,103,0.45),transparent_48%),linear-gradient(155deg,#14284c,#0a172e_72%)] px-5 pt-12 pb-7 text-center text-white shadow-[0_26px_65px_rgba(2,7,19,0.7)] sm:px-9 sm:pt-11 sm:pb-9"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={close}
          aria-label="Close welcome popup"
          className="absolute top-4 right-4 grid size-9 place-items-center rounded-full border border-white/15 text-white/80 transition-colors hover:bg-white/10"
        >
          <X size={18} aria-hidden="true" />
        </button>

        <p className="inline-flex items-center gap-2 rounded-full border border-[#ca972b]/50 bg-[#ca972b]/10 px-3.5 py-2 font-sans text-[11px] font-bold tracking-[0.14em] text-[#f1ca7d] uppercase">
          <span aria-hidden="true">✦</span>
          Voltera Member Access
        </p>

        <h2
          id="welcome-title"
          className="font-heading mt-5 text-[clamp(29px,5vw,38px)] leading-[1.2] font-semibold tracking-[-0.03em]"
        >
          Welcome to
          <span className="block text-[#f1ca7d]">
            Voltera <span aria-hidden="true">👋</span>
          </span>
        </h2>

        <p className="mx-auto mt-3 max-w-[405px] font-sans text-[15px] leading-relaxed text-slate-300">
          Your <strong className="text-[#f1ca7d]">15% off</strong> first order
          is ready. We&apos;re excited to welcome you to Voltera Sciences.
        </p>

        <div className="mt-6 rounded-[14px] border border-[#ca972b]/35 bg-white/5 p-4 sm:p-5">
          <p className="font-sans text-[11px] font-bold tracking-[0.14em] text-slate-300 uppercase">
            Your Exclusive Welcome Code
          </p>

          <div className="mt-3 flex items-stretch gap-2.5">
            <span className="flex min-w-0 flex-1 items-center justify-center rounded-[10px] border border-dashed border-[#ca972b]/60 bg-[#040d20]/50 px-2 py-3 font-sans text-[18px] font-extrabold tracking-[0.06em] text-[#f1ca7d] sm:text-[21px]">
              {CODE}
            </span>
            <button
              type="button"
              onClick={copyCode}
              className="min-w-[92px] rounded-[10px] border border-[#ca972b]/50 bg-[#ca972b]/15 px-3 font-sans text-[13px] font-bold text-[#f1ca7d] transition-colors hover:bg-[#ca972b]/25"
            >
              <span aria-live="polite">{copied ? "Copied!" : "Copy Code"}</span>
            </button>
          </div>

          <p className="mt-3.5 font-sans text-[12px] leading-relaxed text-slate-300">
            Enter <strong className="text-[#f1ca7d]">{CODE}</strong> at checkout
            to receive 15% off your first eligible order.
          </p>
        </div>

        <Link
          href="/shop"
          onClick={close}
          className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-[10px] bg-[linear-gradient(105deg,#f4d896,#dca75a)] font-sans text-[15px] font-bold text-[#101c32] transition-opacity hover:opacity-90"
        >
          Start Shopping <span aria-hidden="true">→</span>
        </Link>

        <p className="mt-5 font-sans text-[12px] text-slate-400">
          ◆ Research Use Only &nbsp;•&nbsp; Qualified Researchers
        </p>
      </div>
    </div>
  );
}
