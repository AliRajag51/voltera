"use client";

import { useEffect } from "react";
import { useCatalog } from "@/context/CatalogContext";

// The same quiet period Retainful uses on WordPress.
const REPEAT_AFTER_MS = 10 * 60_000;

/** Notes that a signed-in customer viewed this product. Shows nothing. */
export default function ProductViewTracker({ productId }) {
  const { signedIn } = useCatalog();

  useEffect(() => {
    if (!signedIn || !productId) return;
    const key = `viewed-product-${productId}`;
    try {
      if (Date.now() - Number(sessionStorage.getItem(key) || 0) < REPEAT_AFTER_MS) return;
      sessionStorage.setItem(key, String(Date.now()));
    } catch {
      return;
    }
    fetch("/api/viewed-product", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product_id: productId }),
      keepalive: true,
    }).catch(() => {});
  }, [signedIn, productId]);

  return null;
}
