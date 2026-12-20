import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Clock, FlaskConical } from "lucide-react";

/* Blog cards, the featured "Latest" post and the pager. No hooks, so they
   render on the server and inside the client-side filter alike. */

export const blogPagePath = (page) => (page > 1 ? `/blog/page/${page}` : "/blog");

export function longDate(iso) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

function dayMonth(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return {
    day: date.toLocaleDateString("en-US", { day: "2-digit", timeZone: "UTC" }),
    month: date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
  };
}

function Cover({ post, sizes, priority = false, tall = false }) {
  const date = dayMonth(post.date);
  return (
    <div className={`blog-cover ${tall ? "blog-cover--tall" : ""}`}>
      {post.cover ? (
        <Image src={post.cover.src} alt={post.cover.alt} fill sizes={sizes} priority={priority} className="blog-cover__img" />
      ) : (
        <span className="blog-cover__placeholder" aria-hidden="true">
          <FlaskConical size={34} strokeWidth={1.4} />
        </span>
      )}
      {date ? (
        <time className="blog-cover__date" dateTime={post.date}>
          <strong>{date.day}</strong>
          <span>{date.month}</span>
        </time>
      ) : null}
      {post.sample ? <span className="blog-cover__sample">Sample</span> : null}
    </div>
  );
}

function Meta({ post }) {
  return (
    <p className="blog-meta">
      <span className="blog-meta__topic">{post.category}</span>
      <span aria-hidden="true" className="blog-meta__dot" />
      <span className="blog-meta__time">
        <Clock size={13} aria-hidden="true" /> {post.minutes} min read
      </span>
    </p>
  );
}

export function BlogCard({ post, headingLevel = 2 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <article className="blog-card group">
      <Cover post={post} sizes="(max-width: 699px) calc(100vw - 40px), (max-width: 1099px) 46vw, 400px" />
      <div className="blog-card__body">
        <Meta post={post} />
        <Heading className="blog-card__title">
          <Link href={`/blog/${post.slug}`} className="blog-card__link">
            {post.title}
          </Link>
        </Heading>
        <p className="blog-card__excerpt">{post.excerpt}</p>
        <span className="blog-card__more" aria-hidden="true">
          Read article <ArrowUpRight size={15} />
        </span>
      </div>
    </article>
  );
}

export function FeaturedPost({ post }) {
  return (
    <article className="blog-card blog-card--featured group">
      <Cover post={post} sizes="(max-width: 959px) calc(100vw - 40px), 640px" priority tall />
      <div className="blog-card__body">
        <p className="blog-flag">Latest article</p>
        <Meta post={post} />
        <h2 className="blog-card__title">
          <Link href={`/blog/${post.slug}`} className="blog-card__link">
            {post.title}
          </Link>
        </h2>
        <p className="blog-card__excerpt">{post.excerpt}</p>
        <span className="blog-card__cta" aria-hidden="true">
          Read the article <ArrowRight size={16} />
        </span>
      </div>
    </article>
  );
}

export function BlogPager({ page, pages }) {
  if (pages <= 1) return null;
  const numbers = Array.from({ length: pages }, (_, index) => index + 1);
  const step = (target, label, icon, rel) =>
    target ? (
      <Link href={blogPagePath(target)} className="blog-pager__step" rel={rel}>
        {icon === "left" ? <ArrowLeft size={16} aria-hidden="true" /> : null}
        {label}
        {icon === "right" ? <ArrowRight size={16} aria-hidden="true" /> : null}
      </Link>
    ) : (
      <span className="blog-pager__step" aria-hidden="true" data-disabled="true">
        {icon === "left" ? <ArrowLeft size={16} /> : null}
        {label}
        {icon === "right" ? <ArrowRight size={16} /> : null}
      </span>
    );
  return (
    <nav className="blog-pager" aria-label="Blog pages">
      {step(page > 1 ? page - 1 : null, "Newer", "left", "prev")}
      <ol>
        {numbers.map((number) => (
          <li key={number}>
            <Link href={blogPagePath(number)} aria-current={number === page ? "page" : undefined} aria-label={`Page ${number}`}>
              {number}
            </Link>
          </li>
        ))}
      </ol>
      {step(page < pages ? page + 1 : null, "Older", "right", "next")}
    </nav>
  );
}
