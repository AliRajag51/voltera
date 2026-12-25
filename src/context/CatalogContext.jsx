"use client";

import { useRouter } from "next/navigation";
import { BOGO_ENDS_AT } from "@/lib/bogo-end";
import { createContext, useContext, useEffect, useMemo, useState } from "react";

/*
 * The WooCommerce catalogue, loaded once on the server (src/lib/wp/catalog.js)
 * in the root layout and handed to client components through context. This
 * replaces the old hand-typed src/data/products.js.
 */
const CatalogContext = createContext(null);

export function CatalogProvider({
  products = [],
  signedIn = false,
  bogoLive: bogoKnownLive = false,
  bogoEnded: bogoEndedAtRender = false,
  campaign = null,
  children,
}) {
  const router = useRouter();
  const campaignOn = campaign?.on === true;
  const giftDay = campaign?.giftDay === true;
  const changesAt = campaign?.changesAt ?? null;
  const serverNow = campaign?.now ?? 0;

  // Prices change at midnight: a page left open gets the new day's, spread over
  // a few seconds so that every open page does not ask at once.
  useEffect(() => {
    if (!changesAt) return;
    const wait = changesAt - serverNow + 1000 + Math.random() * 5000;
    if (wait > 2 ** 31 - 1) return;
    const id = setTimeout(() => router.refresh(), Math.max(1000, wait));
    return () => clearTimeout(id);
  }, [changesAt, serverNow, router]);

  // Whether a buy-one-get-one offer is running. The server usually knows, so
  // badges come with the page; otherwise ask, and until then it reads as "no".
  const [bogoLive, setBogoLive] = useState(bogoKnownLive);

  // The BOGO's announced end (lib/bogo-end). The server says whether it has
  // passed, so a page rendered after it never shows BOGO at all. A page open at
  // that moment drops it then, and asks the server for its BOGO-free version.
  const [bogoOver, setBogoOver] = useState(bogoEndedAtRender);
  useEffect(() => {
    if (bogoOver) return;
    const left = BOGO_ENDS_AT - Date.now();
    if (left > 2 ** 31 - 1) return;
    const id = setTimeout(() => {
      setBogoOver(true);
      router.refresh();
    }, Math.max(0, left) + 1000);
    return () => clearTimeout(id);
  }, [bogoOver, router]);

  useEffect(() => {
    if (bogoKnownLive) {
      setBogoLive(true);
      return;
    }
    let active = true;
    fetch("/api/bogo")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => active && setBogoLive(data?.live === true))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [bogoKnownLive]);

  const value = useMemo(() => {
    const active = products.filter((product) => product.active !== false);
    const bySlug = new Map(active.map((product) => [product.slug, product]));
    const dropIds = new Set(
      active.flatMap((product) =>
        product.variants.filter((variant) => variant.dailyDrop).map((variant) => variant.wooId),
      ),
    );
    const byId = new Map(active.map((product) => [String(product.id), product]));
    return {
      products: active,
      signedIn,
      // The Countdown to Christmas is running.
      campaignOn,
      giftDay,
      // The BOGO has ended: hide everything about it.
      bogoEnded: bogoOver,
      // Bac Water, other research supplies and a Daily Drop are never part of
      // the offer. Pass the strength shown; otherwise it is the default one.
      isBogo: (product, variant = product?.variants?.[product.defaultVariant ?? 0]) =>
        Boolean(product) && bogoLive && !bogoOver && product.form !== "supplies" && !variant?.dailyDrop,
      /** Is this variation (or simple product) ID in today's Daily Drop? */
      isDailyDrop: (id) => dropIds.has(Number(id)),
      getProductBySlug: (slug) => bySlug.get(slug) || null,
      getProductById: (id) => byId.get(String(id)) || null,
    };
  }, [products, signedIn, bogoLive, bogoOver, campaignOn, giftDay]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const context = useContext(CatalogContext);
  if (!context) throw new Error("useCatalog must be used inside <CatalogProvider>.");
  return context;
}

/** Shorthand for the common case. */
export function useProducts() {
  return useCatalog().products;
}
