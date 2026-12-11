"use client";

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
  children,
}) {
  // Whether a buy-one-get-one offer is running. The server usually knows, so
  // badges come with the page; otherwise ask, and until then it reads as "no".
  const [bogoLive, setBogoLive] = useState(bogoKnownLive);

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
    const byId = new Map(active.map((product) => [String(product.id), product]));
    return {
      products: active,
      signedIn,
      // Bac Water and other research supplies are never part of the offer.
      isBogo: (product) => Boolean(product) && bogoLive && product.form !== "supplies",
      getProductBySlug: (slug) => bySlug.get(slug) || null,
      getProductById: (id) => byId.get(String(id)) || null,
    };
  }, [products, signedIn, bogoLive]);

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
