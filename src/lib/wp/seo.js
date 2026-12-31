import "server-only";
import { cache } from "react";
import { WP_URL } from "./store-api";
import { serverHeader } from "./server-header";
import { decodeText, getProductRows } from "./catalog";

/*
 * Page titles and descriptions for search engines, typed in WordPress in the
 * Yoast SEO box of a page, product or post ("SEO title", "Meta description").
 *
 * An empty Yoast box keeps the page's own title and description, and so does a
 * failed read. Changes in WordPress show here within about ten minutes.
 */

const REVALIDATE = 600;
const BRAND = "Voltera Sciences";
// What Yoast answers when its title box is empty: "<page name> - Voltera Sciences".
const UNTYPED_TITLE = / - Voltera Sciences$/;
// Notes to the editor that were left in some description boxes.
const EDITOR_NOTE = /\brecommend (adding|listing)\b/i;

async function readRows(type) {
  // WordPress leaves members-only products out of its public list; the
  // catalogue's own read has them all, and is already cached.
  if (type === "product") return getProductRows();

  const fields = "slug,yoast_head_json.title,yoast_head_json.description";
  const response = await fetch(`${WP_URL}/wp-json/wp/v2/${type}?per_page=100&_fields=${fields}`, {
    headers: { Accept: "application/json", "User-Agent": "VolteraStorefront/1.0 (+https://volterasciences.com)", ...serverHeader() },
    signal: AbortSignal.timeout(10_000),
    next: { revalidate: REVALIDATE, tags: ["seo"] },
  });
  if (!response.ok) throw new Error(`WordPress ${type} answered ${response.status}.`);
  return response.json();
}

/* type: "pages", "product" or "posts", as WordPress names them. */
const readAll = cache(async (type) => {
  const bySlug = new Map();
  if (!WP_URL) return bySlug;

  const rows = await readRows(type);
  const uses = new Map();
  for (const row of rows) {
    const text = row.yoast_head_json?.description;
    if (text) uses.set(text, (uses.get(text) || 0) + 1);
  }
  for (const row of rows) {
    const title = decodeText(row.yoast_head_json?.title || "");
    const text = row.yoast_head_json?.description || "";
    // The same description on several items is a copy-and-paste mistake.
    const usable = text && uses.get(text) === 1 && !EDITOR_NOTE.test(text);
    bySlug.set(row.slug, {
      title: title && !UNTYPED_TITLE.test(title) ? title : null,
      description: usable ? decodeText(text) : null,
    });
  }
  return bySlug;
});

/** Metadata for one page: Yoast's text where it is filled in, else `own`. */
export async function seoFor(type, slug, path, own = {}) {
  const typed = (await readAll(type).catch(() => null))?.get(slug);
  const title = typed?.title || own.title;
  const description = typed?.description || own.description;
  return {
    ...own,
    // A title that already names the brand must not get it added again.
    ...(title && { title: title.includes(BRAND) || typed?.title ? { absolute: title } : title }),
    ...(description && { description }),
    alternates: { canonical: path },
  };
}

/** `export const generateMetadata = pageSeo("contact", "/contact", { … })` */
export function pageSeo(slug, path, own) {
  return () => seoFor("pages", slug, path, own);
}
