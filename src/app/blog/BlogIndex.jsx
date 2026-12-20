import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, FileCheck2 } from "lucide-react";
import PageHero from "@/components/PageHero";
import { BlogCard, BlogPager, FeaturedPost, blogPagePath } from "@/components/blog/BlogCard";
import { BlogBrowser, BlogFilterBar } from "@/components/blog/BlogBrowser";
import { BLOG_PAGE_SIZE, getBlog, pageCount, toCard, topicsOf } from "@/lib/wp/blog";
import "./blog.css";

const SITE = "https://www.volterasciences.com";
const TITLE = "Research Journal";
const DESCRIPTION =
  "Research notes from Voltera Sciences: certificates of analysis, HPLC and mass spectrometry, lab handling, storage and documentation for qualified research teams.";

export async function blogIndexMetadata(page) {
  const { posts } = await getBlog();
  return {
    title: page > 1 ? `${TITLE} – Page ${page}` : `${TITLE}: Peptide Research Notes & Lab Guides`,
    description: DESCRIPTION,
    alternates: { canonical: blogPagePath(page) },
    openGraph: { type: "website", url: `${SITE}${blogPagePath(page)}`, title: `${TITLE} | Voltera Sciences`, description: DESCRIPTION },
    // An empty blog is not for search engines.
    robots: posts.some((post) => !post.sample) ? undefined : { index: false, follow: true },
  };
}

export async function BlogIndex({ page }) {
  const { posts } = await getBlog();
  const pages = pageCount(posts.length);
  if (page > pages) notFound();

  const cards = posts.map(toCard);
  const topics = topicsOf(posts);
  const onPage = cards.slice((page - 1) * BLOG_PAGE_SIZE, page * BLOG_PAGE_SIZE);
  const featured = page === 1 ? onPage[0] : null;
  const rest = page === 1 ? onPage.slice(1) : onPage;

  const listing = (
    <>
      {featured ? <FeaturedPost post={featured} /> : null}
      {rest.length ? (
        <section aria-label={page === 1 ? "More articles" : `Articles, page ${page}`} className="blog-section">
          {page === 1 ? (
            <div className="blog-section__head">
              <h2>More articles</h2>
              <span className="blog-section__rule" aria-hidden="true" />
            </div>
          ) : null}
          <div className="blog-grid">
            {rest.map((post) => (
              <BlogCard key={post.slug} post={post} headingLevel={page === 1 ? 3 : 2} />
            ))}
          </div>
        </section>
      ) : null}
      <BlogPager page={page} pages={pages} />
    </>
  );

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}/blog` },
      ...(page > 1 ? [{ "@type": "ListItem", position: 3, name: `Page ${page}`, item: `${SITE}${blogPagePath(page)}` }] : []),
    ],
  };

  return (
    <main className="blog-page min-h-screen bg-white">
      <PageHero
        title="Research"
        highlight="Journal"
        breadcrumb={page > 1 ? `Blog · Page ${page}` : "Blog"}
        description="Practical notes on certificates of analysis, purity testing, lab handling and documentation, written for qualified research teams."
      />

      <div className="page-shell blog-layout">
        {posts.length === 0 ? (
          <div className="blog-empty blog-empty--page">
            <BookOpen size={32} aria-hidden="true" />
            <h2>New articles are on the way</h2>
            <p>Until then, every compound is listed in the shop with its certificate of analysis.</p>
            <div className="blog-empty__actions">
              <Link href="/shop" className="blog-button">
                Browse the shop <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link href="/coa" className="blog-button blog-button--ghost">
                <FileCheck2 size={16} aria-hidden="true" /> COA library
              </Link>
            </div>
          </div>
        ) : (
          <Suspense
            fallback={
              <>
                <BlogFilterBar topics={topics} />
                {listing}
              </>
            }
          >
            <BlogBrowser cards={cards} topics={topics}>
              {listing}
            </BlogBrowser>
          </Suspense>
        )}

        <p className="blog-ruo">
          <span aria-hidden="true">◆</span> For laboratory research use only. Not for human or animal consumption. Articles are educational and
          make no therapeutic claims.
        </p>
      </div>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c") }} />
    </main>
  );
}
