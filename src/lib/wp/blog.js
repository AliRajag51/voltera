import "server-only";
import { cache } from "react";
import { WP_URL } from "./store-api";
import { serverHeader } from "./server-header";
import { decodeText } from "./catalog";
import { SAMPLE_POSTS } from "@/data/blog-samples";

/*
 * The blog, read from WordPress posts (Posts > Add New in wp-admin).
 *
 * The SEO team writes in WordPress; the storefront shows the posts at /blog and
 * /blog/<slug>. One anonymous wp/v2/posts read per 100 posts, with the cover,
 * categories and author embedded, cached for an hour (tag "blog"), so a visitor
 * never causes a WordPress request.
 *
 * WordPress's default "Hello world!" post is never shown.
 *
 * Local preview only: BLOG_SAMPLES=1 in .env.local adds clearly marked sample
 * articles so the design can be reviewed before real posts exist. Ignored on
 * Vercel, so they can never reach the live site.
 */

export const BLOG_TAG = "blog";
export const BLOG_PAGE_SIZE = 9;
const REVALIDATE = 3600;
const PER_PAGE = 100;
const MAX_PAGES = 10;
const HIDDEN_SLUGS = new Set(["hello-world"]);
const WORDS_PER_MINUTE = 230;

const samplesOn = () => process.env.BLOG_SAMPLES === "1" && !process.env.VERCEL;

/* ------------------------------------------------------------ reading */

async function readPage(page) {
  const fields = "id,slug,date,modified,date_gmt,modified_gmt,title,excerpt,content,_links,_embedded";
  const url = `${WP_URL}/wp-json/wp/v2/posts?per_page=${PER_PAGE}&page=${page}&status=publish&_embed=wp:featuredmedia,wp:term,author&_fields=${fields}`;
  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "VolteraStorefront/1.0 (+https://volterasciences.com)", ...serverHeader() },
    signal: AbortSignal.timeout(15_000),
    next: { revalidate: REVALIDATE, tags: [BLOG_TAG] },
  });
  // A page past the last one answers 400; anything else is a real failure.
  if (response.status === 400 && page > 1) return [];
  if (!response.ok) throw new Error(`WordPress posts answered ${response.status}.`);
  const body = await response.json();
  return Array.isArray(body) ? body : [];
}

async function readAllPosts() {
  if (!WP_URL) return [];
  const posts = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const batch = await readPage(page);
    posts.push(...batch);
    if (batch.length < PER_PAGE) break;
  }
  return posts.map(toPost).filter((post) => post && !HIDDEN_SLUGS.has(post.slug));
}

function toPost(raw) {
  if (!raw?.slug || !raw?.content?.rendered) return null;
  const media = raw._embedded?.["wp:featuredmedia"]?.[0];
  const categories = (raw._embedded?.["wp:term"] || [])
    .flat()
    .filter((term) => term?.taxonomy === "category" && term.name !== "Uncategorized")
    .map((term) => ({ name: decodeText(term.name), slug: term.slug }));
  const tags = (raw._embedded?.["wp:term"] || [])
    .flat()
    .filter((term) => term?.taxonomy === "post_tag")
    .map((term) => decodeText(term.name));
  const html = raw.content.rendered;
  return {
    slug: raw.slug,
    title: decodeText(stripTags(raw.title?.rendered || "")),
    excerpt: summaryOf(raw.excerpt?.rendered || "", html),
    date: raw.date_gmt ? `${raw.date_gmt}Z` : raw.date,
    modified: raw.modified_gmt ? `${raw.modified_gmt}Z` : raw.modified || null,
    author: raw._embedded?.author?.[0]?.name || "Voltera Sciences",
    categories,
    tags,
    cover: media?.source_url ? { src: media.source_url, alt: decodeText(media.alt_text || "") } : null,
    html,
    sample: false,
  };
}

/* ------------------------------------------------------------- public */

/**
 * Every published post, newest first, with its cleaned HTML, headings and
 * reading time. `source` is "wordpress", "samples" or "none".
 */
export const getBlog = cache(async () => {
  let posts = [];
  let source = "none";
  try {
    posts = await readAllPosts();
    if (posts.length) source = "wordpress";
  } catch (error) {
    console.error("[blog] WordPress posts could not be read:", error?.message || error);
  }
  if (samplesOn()) {
    posts = [...posts, ...SAMPLE_POSTS.map((post) => ({ ...post, sample: true }))];
    if (source === "none") source = "samples";
  }
  const ready = posts
    .map((post) => {
      const { html, headings } = prepareHtml(post.html);
      return { ...post, html, headings, minutes: readingMinutes(html) };
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  return { posts: ready, source };
});

export async function getPost(slug) {
  const { posts } = await getBlog();
  return posts.find((post) => post.slug === slug) || null;
}

/** A post without its HTML, for cards and the client-side filter. */
export function toCard(post) {
  return {
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    date: post.date,
    minutes: post.minutes,
    category: post.categories[0]?.name || "Research notes",
    topics: post.categories.map((item) => item.name),
    cover: post.cover,
    sample: post.sample,
  };
}

/** Topic chips: every category with its post count, most used first. */
export function topicsOf(posts) {
  const counts = new Map();
  for (const post of posts) for (const { name } of post.categories) counts.set(name, (counts.get(name) || 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function pageCount(total) {
  return Math.max(1, Math.ceil(total / BLOG_PAGE_SIZE));
}

/** Up to three posts sharing a category, then the newest others. */
export function relatedPosts(post, posts, limit = 3) {
  const mine = new Set(post.categories.map((item) => item.slug));
  const others = posts.filter((item) => item.slug !== post.slug);
  const shared = others.filter((item) => item.categories.some((cat) => mine.has(cat.slug)));
  return [...new Set([...shared, ...others])].slice(0, limit);
}

export function neighbours(post, posts) {
  const index = posts.findIndex((item) => item.slug === post.slug);
  return { newer: index > 0 ? posts[index - 1] : null, older: index >= 0 && index < posts.length - 1 ? posts[index + 1] : null };
}

/** Catalogue products the post names in its title, text or tags (up to 3). */
export function productsForPost(post, catalog, limit = 3) {
  const text = `${post.title} ${post.tags.join(" ")} ${stripTags(post.html)}`.toLowerCase();
  const named = catalog.filter((product) => {
    const name = product.name.toLowerCase().replace(/\s*\(.*?\)\s*/g, " ").trim();
    return name.length > 3 && text.includes(name);
  });
  return named.slice(0, limit);
}

/* ----------------------------------------------------------- helpers */

function stripTags(html = "") {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function summaryOf(excerpt, html, max = 200) {
  const text = decodeText(stripTags(excerpt || html)).replace(/\[[^\]]*\]/g, "").replace(/\s*(Continue reading|Read more).*$/i, "").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max).replace(/\s+\S*$/, "").replace(/[,;:.]$/, "")}…`;
}

function readingMinutes(html) {
  const words = stripTags(html).split(" ").filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

const slugify = (text) =>
  decodeText(stripTags(text))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "section";

/**
 * Make WordPress HTML safe to show and ready for the table of contents.
 * Editors are trusted staff, but the post is still cleaned: no scripts,
 * styles, forms or event handlers, and only YouTube/Vimeo embeds. Links to the
 * old WordPress pages become storefront links. Every h2/h3 gets an id.
 */
function prepareHtml(raw = "") {
  let html = String(raw)
    .replace(/<(script|style|noscript|form|object|embed|link|meta|base)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<(script|style|noscript|form|object|embed|link|meta|base|input|button|select|textarea)\b[^>]*\/?>/gi, "")
    .replace(/<iframe\b(?![^>]*\bsrc=["']https:\/\/(?:www\.youtube(?:-nocookie)?\.com|player\.vimeo\.com)\/)[\s\S]*?(?:<\/iframe>|\/>)/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data):[^"']*\2/gi, ' $1="#"')
    .replace(/\sstyle\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/href=(["'])https?:\/\/(?:www\.)?volterasciences\.com(\/(?!wp-content)[^"']*)\1/gi, 'href=$1$2$1');

  // Open other sites in a new tab, safely.
  html = html.replace(/<a\b([^>]*\bhref=["']https?:\/\/[^"']+["'][^>]*)>/gi, (tag, attrs) =>
    /target=/i.test(attrs) ? tag : `<a${attrs} target="_blank" rel="noopener noreferrer">`,
  );
  // Lazy images.
  html = html.replace(/<img\b(?![^>]*\bloading=)/gi, '<img loading="lazy" decoding="async"');

  const headings = [];
  const used = new Map();
  html = html.replace(/<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/gi, (match, level, attrs, inner) => {
    const text = decodeText(stripTags(inner));
    if (!text) return match;
    const existing = attrs.match(/\sid=["']([^"']+)["']/i)?.[1];
    let id = existing || slugify(text);
    if (!existing) {
      const seen = used.get(id) || 0;
      used.set(id, seen + 1);
      if (seen) id = `${id}-${seen + 1}`;
    }
    headings.push({ id, text, level: Number(level) });
    return existing ? match : `<h${level}${attrs} id="${id}">${inner}</h${level}>`;
  });
  return { html, headings };
}
