"use client";

import { useCatalog } from "@/context/CatalogContext";

export { BOGO_ENDS_AT, BOGO_ENDS_TEXT } from "@/lib/bogo-end";

/*
 * Shows its children while the BOGO runs, `fallback` (or nothing) once its
 * announced end has passed. The ended state comes from the server with the
 * page, so after the end nothing BOGO is ever drawn, not even for a moment.
 */
export default function BogoEnds({ children, fallback = null }) {
  const { bogoEnded } = useCatalog();
  return bogoEnded ? fallback : children;
}
