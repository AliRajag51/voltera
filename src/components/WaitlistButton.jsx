"use client";

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { BellRing, Check, Loader2, Mail } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import { trackBlogEvent as trackEvent } from "@/lib/tracking";

/*
 * "Join the waitlist" for a sold-out product or strength.
 *
 * One waitlist system (WooCommerce's Back in Stock Notifications, through
 * /api/waitlist), one list per product id: a strength's variation id, or the
 * product id for a simple product. After joining, this product's button turns
 * into a greyed "You're on the list" for this shopper; other products are
 * unaffected. WooCommerce emails the list when the product is back in stock.
 *
 * Signed-in shoppers join in one click with their account email; a guest types
 * an email. Which products the shopper already waits for is read once per page
 * and shared by every button.
 */

let waiting = new Set();
let loaded = null;
const listeners = new Set();
const notify = () => listeners.forEach((listener) => listener());
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

function loadStatus() {
  if (!loaded) {
    loaded = fetch("/api/waitlist", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { productIds: [] }))
      .then((data) => {
        waiting = new Set((data?.productIds || []).map(String));
        notify();
      })
      .catch(() => {});
  }
  return loaded;
}

function markWaiting(id) {
  waiting = new Set(waiting).add(String(id));
  notify();
}

function unmarkWaiting(id) {
  const next = new Set(waiting);
  next.delete(String(id));
  waiting = next;
  notify();
}

export default function WaitlistButton({ productId, productName = "", size = "lg", className = "" }) {
  const { signedIn } = useCatalog();
  const id = String(productId ?? "");
  const joined = useSyncExternalStore(subscribe, () => waiting.has(id), () => false);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [usedEmail, setUsedEmail] = useState("");
  const inputId = useId();

  useEffect(() => {
    if (signedIn) loadStatus();
  }, [signedIn]);

  // Arriving from an email's "Unsubscribe" link (WordPress adds ?waitlist=left).
  useEffect(() => {
    if (size === "sm" || typeof window === "undefined") return;
    const state = new URLSearchParams(window.location.search).get("waitlist");
    if (state === "left") setNotice("You've left the waitlist for this product.");
    else if (state === "invalid") setNotice("That unsubscribe link has expired or was already used.");
  }, [size]);

  if (!id) return null;

  const join = async (event) => {
    event?.preventDefault();
    event?.stopPropagation();
    if (busy) return;
    if (!signedIn && !open) {
      setOpen(true);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: id, ...(signedIn ? {} : { email }) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Something went wrong. Please try again.");
      markWaiting(id);
      if (!signedIn) setUsedEmail(email);
      setNotice("");
      setOpen(false);
      trackEvent("join_waitlist", { item_id: id, item_name: productName });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const leave = async (event) => {
    event?.preventDefault();
    event?.stopPropagation();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/waitlist", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: id, ...(signedIn ? {} : { email: usedEmail }) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Something went wrong. Please try again.");
      unmarkWaiting(id);
      setNotice("You've left the waitlist for this product.");
      trackEvent("leave_waitlist", { item_id: id, item_name: productName });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const small = size === "sm";
  const base = small
    ? "h-9 sm:h-11 text-ng-data gap-1.5 px-3"
    : "h-12 sm:h-[52px] text-ng-data gap-2 px-4";

  if (joined) {
    return (
      <div className={className}>
        <button
          type="button"
          disabled
          aria-disabled="true"
          className={`flex w-full cursor-default items-center justify-center rounded-full border border-[var(--hairline,#d9e2e8)] bg-[var(--navy-wash,#e4ecf4)] font-sans font-bold text-[var(--navy,#152e4d)] ${base}`}
        >
          <Check size={16} strokeWidth={2.4} aria-hidden="true" />
          <span>You&rsquo;re on the list</span>
        </button>
        <p className={`mt-2 text-center font-sans text-[var(--color-muted,#5b6773)] ${small ? "text-[11.5px]" : "text-[12.5px]"}`}>
          {!small && <>Check your inbox for a confirmation. </>}
          {(signedIn || usedEmail) && (
            <button
              type="button"
              onClick={leave}
              disabled={busy}
              className="font-semibold text-[var(--navy,#152e4d)] underline underline-offset-2 hover:text-[var(--gold-deep,#98621d)] disabled:opacity-50"
            >
              {busy ? "Leaving…" : "Leave waitlist"}
            </button>
          )}
        </p>
        {error ? (
          <p role="alert" className="mt-1 text-center font-sans text-[12.5px] font-semibold text-red-700">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className={className} onClick={(event) => event.stopPropagation()}>
      {open && !signedIn ? (
        <form onSubmit={join} className="flex w-full flex-col gap-2">
          <label htmlFor={inputId} className="sr-only">
            Email for back-in-stock alert
          </label>
          <div className="relative">
            <Mail size={15} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--color-muted,#5b6773)]" />
            <input
              id={inputId}
              type="email"
              required
              autoFocus
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Your email"
              className={`w-full rounded-full border border-[var(--hairline,#d9e2e8)] bg-white pr-3 pl-9 font-sans text-[14px] text-[var(--navy,#152e4d)] outline-none focus:border-[var(--navy-soft,#2b4c74)] ${small ? "h-9 sm:h-10" : "h-11"}`}
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className={`btn-primary flex w-full items-center justify-center rounded-full font-bold ${base}`}
          >
            {busy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <BellRing size={16} aria-hidden="true" />}
            <span>Notify me</span>
          </button>
        </form>
      ) : (
        <button
          type="button"
          onClick={join}
          disabled={busy}
          className={`btn-primary flex w-full items-center justify-center rounded-full font-bold ${base}`}
        >
          {busy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <BellRing size={16} aria-hidden="true" />}
          <span>{small ? "Sold out · Join waitlist" : "Sold out · Join the waitlist"}</span>
        </button>
      )}
      {notice ? (
        <p role="status" className="mt-2 text-center font-sans text-[12.5px] font-semibold text-[var(--navy,#152e4d)]">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-2 text-center font-sans text-[12.5px] font-semibold text-red-700">
          {error}
        </p>
      ) : null}
      {!small && !error && !open && !notice ? (
        <p className="mt-2 text-center font-sans text-[12.5px] text-[var(--color-muted,#5b6773)]">
          Get an email the moment it&rsquo;s back in stock.
        </p>
      ) : null}
    </div>
  );
}
