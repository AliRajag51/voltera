"use client";

import { createContext, useContext, useMemo } from "react";

/*
 * The WooCommerce catalogue, loaded once on the server (src/lib/wp/catalog.js)
 * in the root layout and handed to client components through context. This
 * replaces the old hand-typed src/data/products.js.
 */
const CatalogContext = createContext(null);

export function CatalogProvider({ products = [], signedIn = false, children }) {
  const value = useMemo(() => {
    const active = products.filter((product) => product.active !== false);
    const bySlug = new Map(active.map((product) => [product.slug, product]));
    const byId = new Map(active.map((product) => [String(product.id), product]));
    return {
      products: active,
      signedIn,
      getProductBySlug: (slug) => bySlug.get(slug) || null,
      getProductById: (id) => byId.get(String(id)) || null,
    };
  }, [products, signedIn]);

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
