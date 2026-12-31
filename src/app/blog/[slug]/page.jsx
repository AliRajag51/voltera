import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Clock,
  FileCheck2,
  FlaskConical,
  MessageCircleQuestion,
  ShieldCheck,
} from "lucide-react";
import { BlogCard, longDate } from "@/components/blog/BlogCard";
import { ArticleListen, ArticleShare, ArticleToc, ArticleViewTracker, ReadingProgress } from "@/components/blog/ArticleTools";
import { getBlog, getPost, neighbours, productsForPost, relatedPosts, toCard } from "@/lib/wp/blog";
import { getVisibleCatalog } from "@/lib/wp/catalog";
import { seoFor } from "@/lib/wp/seo";
import "../blog.css";

// Rendered per request like the product pages: the root layout reads the
// sign-in cookie, so this route cannot be pre-built. Posts are cached for an
// hour in src/lib/wp/blog.js.
export const revalidate = 3600;

const SITE = "https://www.volterasciences.com";

export async function generateMetadata({ params }) {
  const post = await getPost((await params).slug);
  if (!post) return {};
  const url = `${SITE}/blog/${post.slug}`;
  const image = post.cover ? { url: post.cover.src, alt: post.cover.alt || post.title } : { url: "/brand/og-image-v3.png" };
  return seoFor("posts", post.slug, `/blog/${post.slug}`, {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      type: "article",
      url,
      siteName: "Voltera Sciences",
      title: post.title,
      description: post.excerpt,
      publishedTime: post.date,
      modifiedTime: post.modified || undefined,
      images: [image],
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.excerpt, images: [image.url] },
    robots: post.sample ? { index: false, follow: false } : undefined,
  });
}

const money = (value) =>
  Number.isFinite(value) ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value) : null;

function fromPrice(product) {
  const prices = product.variants.map((variant) => Number(variant.price)).filter((price) => Number.isFinite(price) && price > 0);
  return prices.length ? Math.min(...prices) : null;
}

export default async function BlogPostPage({ params }) {
  const post = await getPost((await params).slug);
  if (!post) notFound();

  const { posts } = await getBlog();
  const related = relatedPosts(post, posts);
  const { newer, older } = neighbours(post, posts);
  const catalog = await getVisibleCatalog().catch(() => []);
  const named = productsForPost(post, catalog);
  // Never an empty block: fall back to the shop's first products.
  const products = (named.length ? named : catalog.filter((product) => product.form !== "supplies")).slice(0, 3);
  const toc = post.headings.length >= 3 ? post.headings : [];
  const url = `${SITE}/blog/${post.slug}`;
  const updated = post.modified && post.modified.slice(0, 10) !== post.date.slice(0, 10) ? post.modified : null;
  const category = post.categories[0]?.name || "Research notes";

  const articleLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#article`,
        headline: post.title,
        description: post.excerpt,
        url,
        mainEntityOfPage: url,
        datePublished: post.date,
        dateModified: post.modified || post.date,
        articleSection: category,
        keywords: post.tags.join(", ") || undefined,
        wordCount: post.html.replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length,
        timeRequired: `PT${post.minutes}M`,
        image: post.cover ? new URL(post.cover.src, SITE).href : `${SITE}/brand/og-image-v3.png`,
        author: { "@type": "Organization", name: "Voltera Sciences", url: SITE },
        publisher: {
          "@type": "Organization",
          name: "Voltera Sciences",
          url: SITE,
          logo: { "@type": "ImageObject", url: `${SITE}/assets-v/voltera-reference-logo.png` },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}/blog` },
          { "@type": "ListItem", position: 3, name: post.title, item: url },
        ],
      },
    ],
  };

  return (
    <main className="article-page">
      <ReadingProgress targetId="article-body" />
      <ArticleViewTracker slug={post.slug} title={post.title} category={category} />

      <header className="article-hero page-hero-background">
        <div className="page-shell">
          <nav aria-label="Breadcrumb" className="article-crumbs">
            <ol>
              <li>
                <Link href="/">Home</Link>
                <ChevronRight size={13} aria-hidden="true" />
              </li>
              <li>
                <Link href="/blog">Blog</Link>
                <ChevronRight size={13} aria-hidden="true" />
              </li>
              <li aria-current="page">{post.title}</li>
            </ol>
          </nav>

          <div className="article-hero__grid">
            <div>
              <p className="article-eyebrow">
                {post.sample ? <span className="article-sample">Sample</span> : null}
                {category}
              </p>
              <h1>{post.title}</h1>
              {post.excerpt ? <p className="article-lead">{post.excerpt}</p> : null}
              <ul className="article-facts">
                <li>
                  <CalendarDays size={15} aria-hidden="true" />
                  <time dateTime={post.date}>{longDate(post.date)}</time>
                </li>
                <li>
                  <Clock size={15} aria-hidden="true" /> {post.minutes} min read
                </li>
                <li>
                  <ShieldCheck size={15} aria-hidden="true" /> Research use only
                </li>
              </ul>
              <div className="article-byline">
                <div className="article-byline__who">
                  <span className="article-avatar" aria-hidden="true">
                    <Image src="/assets-v/voltera-reference-logo.png" alt="" width={88} height={88} />
                  </span>
                  <span>
                    <strong>Voltera Sciences</strong>
                    <small>Research &amp; Quality Team</small>
                  </span>
                </div>
                <ArticleShare title={post.title} url={url} slug={post.slug} />
              </div>
            </div>

            <div className="article-cover">
              {post.cover ? (
                <Image src={post.cover.src} alt={post.cover.alt} fill priority sizes="(max-width: 1023px) calc(100vw - 40px), 520px" />
              ) : (
                <span className="blog-cover__placeholder" aria-hidden="true">
                  <FlaskConical size={44} strokeWidth={1.3} />
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="page-shell">
        <div className="article-layout" data-has-toc={toc.length > 0}>
          {toc.length ? <ArticleToc headings={toc} /> : null}

          <article className="article-card">
            <div className="article-card__tools">
              <ArticleListen bodyId="article-body" title={post.title} />
              {updated ? (
                <p className="article-updated">
                  Last updated <time dateTime={updated}>{longDate(updated)}</time>
                </p>
              ) : null}
            </div>

            <div id="article-body" className="article-body" dangerouslySetInnerHTML={{ __html: post.html }} />

            {post.tags.length ? (
              <ul className="article-tags" aria-label="Tags">
                {post.tags.map((tag) => (
                  <li key={tag}>#{tag}</li>
                ))}
              </ul>
            ) : null}

            <aside className="article-author" aria-label="About the publisher">
              <span className="article-avatar article-avatar--large" aria-hidden="true">
                <Image src="/assets-v/voltera-reference-logo.png" alt="" width={144} height={144} />
              </span>
              <div>
                <p className="article-author__label">Published by</p>
                <h2>Voltera Sciences Research &amp; Quality Team</h2>
                <p>
                  We source research compounds with independent third-party testing on every lot, and publish each certificate of analysis so
                  research teams can verify exactly what they receive.
                </p>
                <p className="article-author__links">
                  <Link href="/about">
                    About Voltera <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  <Link href="/coa">
                    COA library <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </p>
              </div>
            </aside>

            <div className="article-ruo" role="note">
              <span className="article-ruo__icon" aria-hidden="true">
                <ShieldCheck size={20} />
              </span>
              <div>
                <p className="article-ruo__title">For laboratory research use only</p>
                <p>
                  Not for human or animal consumption. This article is for educational purposes and describes laboratory handling and testing. It
                  makes no medical or therapeutic claims.
                </p>
              </div>
            </div>
          </article>

          <aside className="article-side" aria-label="Keep reading">
            <section className="article-help">
              <span className="article-help__icon" aria-hidden="true">
                <MessageCircleQuestion size={20} />
              </span>
              <h2>Questions about a compound?</h2>
              <p>Our team can help with orders, lot documentation and certificates of analysis.</p>
              <Link href="/contact" className="article-help__cta">
                Contact us <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link href="/coa" className="article-help__more">
                <FileCheck2 size={15} aria-hidden="true" /> View lab reports
              </Link>
            </section>

            {products.length ? (
              <section className="article-products" aria-labelledby="article-products-heading">
                <h2 id="article-products-heading">{named.length ? "Mentioned in this article" : "Popular compounds"}</h2>
                <ul>
                  {products.map((product) => (
                    <li key={product.id}>
                      <Link href={`/products/${product.slug}`} className="article-product">
                        <span className="article-product__media" aria-hidden="true">
                          {product.image ? <Image src={product.image} alt="" width={120} height={120} sizes="64px" /> : <FlaskConical size={22} />}
                        </span>
                        <span className="article-product__body">
                          <strong>{product.name}</strong>
                          {money(fromPrice(product)) ? (
                            <small>
                              {product.variants.length > 1 ? "From " : ""}
                              {money(fromPrice(product))}
                            </small>
                          ) : null}
                          <span className="article-product__cta">
                            View product <ArrowRight size={13} aria-hidden="true" />
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="article-products__note">For laboratory research use only.</p>
              </section>
            ) : null}

            <Link href="/blog" className="article-all">
              <ArrowLeft size={15} aria-hidden="true" /> All articles
            </Link>
          </aside>
        </div>

        {newer || older ? (
          <nav className="post-nav" aria-label="More articles">
            {newer ? (
              <Link href={`/blog/${newer.slug}`} className="post-nav__link">
                <span>
                  <ArrowLeft size={15} aria-hidden="true" /> Newer article
                </span>
                <strong>{newer.title}</strong>
              </Link>
            ) : (
              <span />
            )}
            {older ? (
              <Link href={`/blog/${older.slug}`} className="post-nav__link post-nav__link--older">
                <span>
                  Older article <ArrowRight size={15} aria-hidden="true" />
                </span>
                <strong>{older.title}</strong>
              </Link>
            ) : null}
          </nav>
        ) : null}

        {related.length ? (
          <section className="post-related" aria-labelledby="related-heading">
            <div className="blog-section__head">
              <h2 id="related-heading">Keep reading</h2>
              <span className="blog-section__rule" aria-hidden="true" />
            </div>
            <div className="blog-grid">
              {related.map((item) => (
                <BlogCard key={item.slug} post={toCard(item)} headingLevel={3} />
              ))}
            </div>
          </section>
        ) : null}
      </div>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd).replace(/</g, "\\u003c") }} />
    </main>
  );
}
