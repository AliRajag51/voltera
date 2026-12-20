"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SearchX, X } from "lucide-react";
import { BlogCard } from "./BlogCard";

/* Search and topic filters over the blog.

   The unfiltered list stays the server-rendered page (children), so search
   engines see real content. Filters live in the URL (?q=, ?topic=) so they
   can be shared and the back button works; filtering runs on the list the
   page already has, with no request. */

function matches(card, query, topic) {
  if (topic && !card.topics.includes(topic)) return false;
  if (!query) return true;
  const haystack = `${card.title} ${card.excerpt} ${card.topics.join(" ")}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

export function BlogFilterBar({ topics, query = "", topic = "", onQuery, onTopic }) {
  const inputId = useId();
  return (
    <div className="blog-filters">
      <form className="blog-search" role="search" action="/blog" method="get" onSubmit={(event) => onQuery && event.preventDefault()}>
        <label htmlFor={inputId} className="sr-only">
          Search articles
        </label>
        <Search size={18} aria-hidden="true" className="blog-search__icon" />
        <input
          id={inputId}
          type="search"
          name="q"
          placeholder="Search articles"
          autoComplete="off"
          enterKeyHint="search"
          {...(onQuery ? { value: query, onChange: (event) => onQuery(event.target.value) } : { defaultValue: query })}
        />
        {onQuery && query ? (
          <button type="button" className="blog-search__clear" aria-label="Clear search" onClick={() => onQuery("")}>
            <X size={16} aria-hidden="true" />
          </button>
        ) : null}
      </form>
      {topics.length ? (
        <div className="blog-topics" role="list" aria-label="Topics">
          <button type="button" role="listitem" className="blog-topic" aria-pressed={!topic} onClick={() => onTopic?.("")}>
            All topics
          </button>
          {topics.map((item) => (
            <button
              key={item.name}
              type="button"
              role="listitem"
              className="blog-topic"
              aria-pressed={topic === item.name}
              onClick={() => onTopic?.(topic === item.name ? "" : item.name)}
            >
              {item.name}
              <span className="blog-topic__count">{item.count}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function BlogBrowser({ cards, topics, children }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState(params.get("q") || "");
  const [topic, setTopic] = useState(params.get("topic") || "");

  // Keep the URL in step, without a new history entry per keystroke.
  useEffect(() => {
    const next = new URLSearchParams();
    if (query.trim()) next.set("q", query.trim());
    if (topic) next.set("topic", topic);
    const search = next.toString();
    const target = `${pathname}${search ? `?${search}` : ""}`;
    if (target !== `${pathname}${params.toString() ? `?${params}` : ""}`) router.replace(target, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, topic]);

  const filtering = Boolean(query.trim() || topic);
  const results = useMemo(() => (filtering ? cards.filter((card) => matches(card, query.trim(), topic)) : []), [cards, query, topic, filtering]);

  return (
    <>
      <BlogFilterBar topics={topics} query={query} topic={topic} onQuery={setQuery} onTopic={setTopic} />
      {!filtering ? (
        children
      ) : results.length ? (
        <section aria-live="polite" aria-label="Search results">
          <p className="blog-results-count">
            {results.length} {results.length === 1 ? "article" : "articles"}
            {topic ? ` in ${topic}` : ""}
            {query.trim() ? ` matching “${query.trim()}”` : ""}
          </p>
          <div className="blog-grid">
            {results.map((card) => (
              <BlogCard key={card.slug} post={card} />
            ))}
          </div>
        </section>
      ) : (
        <div className="blog-empty" aria-live="polite">
          <SearchX size={30} aria-hidden="true" />
          <h2>No articles found</h2>
          <p>Try a different word, or browse all topics.</p>
          <button
            type="button"
            className="blog-button blog-button--ghost"
            onClick={() => {
              setQuery("");
              setTopic("");
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </>
  );
}
