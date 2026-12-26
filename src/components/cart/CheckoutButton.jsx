"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LockKeyhole, PackageCheck, ShieldCheck } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { LadderDialog, useLadder } from "./GiftLadder";
import styles from "./checkout-loader.module.css";

/*
 * The way to checkout. WooCommerce takes a few seconds to open, and the page
 * used to sit still until then, so customers pressed again (client, 2026-12-16).
 * From the press until checkout replaces this page, a loader says what is going
 * on.
 *
 * While a free gift that was earned has not been chosen, the press opens
 * the gifts first, and checkout follows from there (client, 2026-12-25).
 */

// After this long, offer the link again in case the connection has stalled.
const SLOW_MS = 15_000;

const COPY = {
  saving: {
    title: "Getting your order ready",
    body: "We are saving the last change to your cart, then opening secure checkout.",
  },
  opening: {
    title: "Taking you to secure checkout",
    body: "This can take a few seconds. Your cart is saved, so please keep this page open.",
  },
};

/**
 * A plain link, not a next/link: that one asked WordPress to prepare a checkout
 * as soon as the cart was on screen, and then again on the press.
 */
export default function CheckoutButton({ className = "", children }) {
  const { busy, items, error } = useCart();
  const [phase, setPhase] = useState(null); // null, "saving" or "opening"
  const [choosing, setChoosing] = useState(false);
  const ladder = useLadder();
  const toChoose = ladder?.toChoose || 0;

  // Coming back from checkout can restore this page exactly as it was left.
  useEffect(() => {
    const restore = (event) => event.persisted && setPhase(null);
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);

  // Pressed while the cart was still saving: go on as soon as it has.
  useEffect(() => {
    if (phase !== "saving" || busy) return;
    if (error || !items.length) {
      setPhase(null); // the cart shows why
      return;
    }
    if (toChoose) {
      setPhase(null);
      setChoosing(true);
      return;
    }
    setPhase("opening");
    window.location.assign("/checkout");
  }, [phase, busy, error, items.length, toChoose]);

  const goToCheckout = () => {
    setChoosing(false);
    // The gifts just chosen are still being saved: the loader waits for them.
    if (busy) {
      setPhase("saving");
      return;
    }
    setPhase("opening");
    window.location.assign("/checkout");
  };

  const press = (event) => {
    if (toChoose && !busy && !phase) {
      event.preventDefault();
      setChoosing(true);
      return;
    }
    // A new tab or window leaves this page as it is.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (phase) {
      event.preventDefault();
    } else if (busy) {
      event.preventDefault();
      setPhase("saving");
    } else {
      setPhase("opening");
    }
  };

  return (
    <>
      <a href="/checkout" onClick={press} aria-busy={Boolean(phase)} className={className}>
        {children}
      </a>
      {choosing && ladder && (
        <LadderDialog ladder={ladder} onClose={() => setChoosing(false)} onCheckout={goToCheckout} />
      )}
      {phase && <CheckoutLoader phase={phase} />}
    </>
  );
}

/** The loader itself; the account page shows it too, after signing in to pay. */
export function CheckoutLoader({ phase = "opening" }) {
  const dialog = useRef(null);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => element?.open && element.close();
  }, []);

  useEffect(() => {
    if (phase !== "opening") return;
    const id = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(id);
  }, [phase]);

  // In the body: the cart drawer it is opened from can be hidden or inert.
  return createPortal(
    <dialog
      ref={dialog}
      data-checkout-loader
      className={styles.overlay}
      aria-labelledby="checkout-loader-title"
      aria-describedby="checkout-loader-body"
      onCancel={(event) => event.preventDefault()}
      // Browsers let a second Escape through; checkout is still on its way.
      onClose={() => dialog.current?.isConnected && dialog.current.showModal()}
    >
      <div className={styles.card}>
        <span className={styles.mark} aria-hidden="true">
          <span className={styles.ring} />
          <LockKeyhole size={26} strokeWidth={1.8} />
        </span>
        <h2 id="checkout-loader-title" aria-live="polite">
          {COPY[phase].title}
        </h2>
        <p id="checkout-loader-body">{COPY[phase].body}</p>
        <span className={styles.progress} aria-hidden="true">
          <i />
        </span>
        <ul>
          <li>
            <ShieldCheck size={17} strokeWidth={1.9} aria-hidden="true" /> Secure checkout
          </li>
          <li>
            <PackageCheck size={17} strokeWidth={1.9} aria-hidden="true" /> Your cart is saved
          </li>
        </ul>
        {slow && (
          <p className={styles.slow} role="status">
            Still connecting. <a href="/checkout">Try again</a>
          </p>
        )}
      </div>
    </dialog>,
    document.body,
  );
}
