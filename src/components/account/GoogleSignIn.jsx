"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

/* Google refuses sign-in inside these apps' built-in browsers. */
const IN_APP =
  /FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|BytedanceWebview|Snapchat|Pinterest|LinkedInApp|; wv\)/i;

function GoogleLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

/** `offerEmails` adds the marketing choice, for the sign-up card. Never pre-ticked. */
export function GoogleButton({ from, offerEmails = false }) {
  const [show, setShow] = useState(false);
  useEffect(() => setShow(!IN_APP.test(navigator.userAgent)), []);
  if (!show) return null;

  return (
    <form method="post" action="/api/auth/google/start" className="mt-7">
      <input type="hidden" name="from" value={from || ""} />
      <button
        type="submit"
        className="flex h-12 w-full items-center justify-center gap-3 rounded-full border border-[#747775] bg-white px-6 font-sans text-[15px] font-semibold text-[#1f1f1f] transition-colors hover:bg-[#f7f8f8]"
      >
        <GoogleLogo />
        Continue with Google
      </button>
      {offerEmails && (
        <label className="text-primary text-ng-data mt-3 flex cursor-pointer items-start gap-2.5 leading-relaxed">
          <input
            type="checkbox"
            name="marketing_consent"
            value="1"
            className="mt-0.5 size-4 shrink-0 accent-[#ca972b]"
          />
          Email me product news and offers. You can unsubscribe at any time.
        </label>
      )}
      <p className="text-muted text-ng-data before:bg-border after:bg-border mt-6 flex items-center gap-3 before:h-px before:flex-1 after:h-px after:flex-1">
        or use your email
      </p>
    </form>
  );
}

/** Shown once to a customer whose email already has an account. */
export function GoogleLink({ onSuccess }) {
  const [email, setEmail] = useState(undefined);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/google/link", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => setEmail(data.email || null))
      .catch(() => setEmail(null));
  }, []);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/google/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (res.ok) return onSuccess(data.to);
      setError(data.error || "Something went wrong. Please try again.");
      if (data.expired) setEmail(null);
    } catch {
      setError("Something went wrong. Please try again.");
    }
    setBusy(false);
  }

  if (email === undefined)
    return (
      <p role="status" className="text-muted text-ng-body py-16">
        Loading...
      </p>
    );

  return (
    <section className="border-border mx-auto my-12 max-w-xl rounded-2xl border bg-white p-5 shadow-sm sm:p-9">
      <h2 className="font-heading text-primary text-[25px]">
        Connect Google to your account
      </h2>
      {email ? (
        <form onSubmit={submit} className="mt-3 space-y-5">
          <p className="text-muted text-ng-body leading-7">
            You already have an account for{" "}
            <strong className="text-primary break-all">{email}</strong>. Enter
            its password once. Next time, Google is all you need.
          </p>
          <label className="text-primary text-ng-data block font-semibold">
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="border-border bg-primary-soft/40 text-charcoal focus:border-primary mt-2 h-12 w-full rounded-xl border px-4 text-base outline-none focus:bg-white"
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="submit"
              disabled={busy}
              className="btn-primary text-ng-data h-12 px-7"
            >
              <span className="relative z-10">
                {busy ? "Please wait..." : "Connect and sign in"}
              </span>
            </button>
            <Link
              href="/account/lost-password"
              className="text-primary text-ng-data font-semibold"
            >
              Forgot password?
            </Link>
          </div>
        </form>
      ) : (
        <p className="text-muted text-ng-body mt-3">
          {error || "That Google sign-in has expired."}{" "}
          <a href="/account" className="text-primary font-semibold underline">
            Back to sign in
          </a>
        </p>
      )}
      {email && error && (
        <p
          role="alert"
          className="text-ng-body mt-5 rounded-xl bg-red-50 px-4 py-3 font-medium text-red-700"
        >
          {error}
        </p>
      )}
    </section>
  );
}
