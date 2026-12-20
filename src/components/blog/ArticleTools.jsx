"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Link2, ListTree, Mail, Pause, Play, Share2, Square, Volume2 } from "lucide-react";
import { trackBlogEvent } from "@/lib/tracking";

/* The article's reading tools: progress bar, table of contents, share and
   listen. All are small client islands on an otherwise server-rendered page. */

/** A thin bar along the top showing how far through the article the reader is. */
export function ReadingProgress({ targetId }) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = target.getBoundingClientRect();
      const total = rect.height - window.innerHeight * 0.6;
      const done = Math.min(Math.max(-rect.top + window.innerHeight * 0.2, 0), Math.max(total, 1));
      setProgress(total > 0 ? done / total : 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [targetId]);
  return (
    <div className="article-progress" aria-hidden="true">
      <span style={{ transform: `scaleX(${progress})` }} />
    </div>
  );
}

/** "On this page": the article's headings, highlighting the one being read. */
export function ArticleToc({ headings }) {
  const [active, setActive] = useState(headings[0]?.id || "");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const nodes = headings.map((heading) => document.getElementById(heading.id)).filter(Boolean);
    if (!nodes.length) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-90px 0px -65% 0px" },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [headings]);

  return (
    <nav className="article-toc" aria-label="On this page" data-open={open}>
      <button type="button" className="article-toc__toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <ListTree size={16} aria-hidden="true" /> On this page
      </button>
      <p className="article-toc__label">
        <ListTree size={15} aria-hidden="true" /> On this page
      </p>
      <ol>
        {headings.map((heading) => (
          <li key={heading.id} data-level={heading.level}>
            <a href={`#${heading.id}`} aria-current={active === heading.id ? "true" : undefined} onClick={() => setOpen(false)}>
              {heading.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

const XIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
    <path d="M18.9 2H22l-6.8 7.8L23 22h-6.3l-4.9-6.4L6.2 22H3l7.3-8.3L1 2h6.4l4.4 5.9L18.9 2Zm-1.1 18h1.7L6.3 3.9H4.5L17.8 20Z" />
  </svg>
);
const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
    <path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.5 1.6-1.5h1.7V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1v2.4H7.7V14h2.7v8h3.1Z" />
  </svg>
);
const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
    <path d="M6.9 8.6H3.6V20h3.3V8.6ZM5.3 3.5a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8ZM20.4 13.5c0-3.1-1.7-4.6-3.9-4.6-1.8 0-2.6 1-3 1.7V8.6h-3.3V20h3.3v-5.6c0-1.5.3-2.9 2.1-2.9 1.8 0 1.8 1.7 1.8 3V20h3.3v-6.5Z" />
  </svg>
);

/** Share buttons: copy link, X, Facebook, LinkedIn, email (and the phone's own share sheet). */
export function ArticleShare({ title, url, slug }) {
  const [copied, setCopied] = useState(false);
  const [native, setNative] = useState(false);
  useEffect(() => setNative(typeof navigator !== "undefined" && typeof navigator.share === "function"), []);
  const shared = (method) => trackBlogEvent("share", { method, content_type: "article", item_id: slug });
  const encoded = encodeURIComponent(url);
  const text = encodeURIComponent(title);
  const links = [
    { name: "X", href: `https://twitter.com/intent/tweet?url=${encoded}&text=${text}`, icon: <XIcon /> },
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encoded}`, icon: <FacebookIcon /> },
    { name: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`, icon: <LinkedInIcon /> },
  ];
  return (
    <div className="article-share" aria-label="Share this article">
      <span className="article-share__label">Share</span>
      {native ? (
        <button
          type="button"
          className="article-share__btn"
          aria-label="Share"
          onClick={() => navigator.share({ title, url }).then(() => shared("native")).catch(() => {})}
        >
          <Share2 size={15} aria-hidden="true" />
        </button>
      ) : null}
      {links.map((link) => (
        <a
          key={link.name}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          className="article-share__btn"
          aria-label={`Share on ${link.name}`}
          onClick={() => shared(link.name.toLowerCase())}
        >
          {link.icon}
        </a>
      ))}
      <a href={`mailto:?subject=${text}&body=${encoded}`} className="article-share__btn" aria-label="Share by email" onClick={() => shared("email")}>
        <Mail size={15} aria-hidden="true" />
      </a>
      <button
        type="button"
        className="article-share__btn"
        aria-label={copied ? "Link copied" : "Copy link"}
        onClick={() => {
          navigator.clipboard?.writeText(url).then(() => {
            setCopied(true);
            shared("copy_link");
            setTimeout(() => setCopied(false), 2000);
          });
        }}
      >
        {copied ? <Check size={15} aria-hidden="true" /> : <Link2 size={15} aria-hidden="true" />}
      </button>
    </div>
  );
}

/** Listen to the article with the browser's own text-to-speech. Hidden where unsupported. */
export function ArticleListen({ bodyId, title }) {
  const [supported, setSupported] = useState(false);
  const [state, setState] = useState("idle"); // idle | playing | paused
  const chunks = useRef([]);
  const index = useRef(0);
  const run = useRef(0);

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window);
    return () => {
      run.current += 1;
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  if (!supported) return null;

  const speakFrom = (at, id) => {
    const synth = window.speechSynthesis;
    if (id !== run.current) return;
    if (at >= chunks.current.length) {
      setState("idle");
      return;
    }
    index.current = at;
    const utterance = new SpeechSynthesisUtterance(chunks.current[at]);
    utterance.lang = "en-US";
    utterance.rate = 1;
    utterance.onend = () => speakFrom(index.current + 1, id);
    synth.speak(utterance);
  };

  const start = () => {
    const body = document.getElementById(bodyId);
    if (!body) return;
    const text = `${title}. ${body.innerText}`.replace(/\s+/g, " ");
    // Short chunks: some browsers stop long utterances part way.
    chunks.current = text.match(/[^.!?]+[.!?]+|\S[^.!?]*$/g) || [text];
    const id = (run.current += 1);
    window.speechSynthesis.cancel();
    setState("playing");
    trackBlogEvent("article_listen", { item_id: bodyId });
    speakFrom(0, id);
  };

  return (
    <div className="article-listen">
      {state === "idle" ? (
        <button type="button" className="article-listen__btn" onClick={start}>
          <Volume2 size={16} aria-hidden="true" /> Listen to article
        </button>
      ) : (
        <>
          <button
            type="button"
            className="article-listen__btn"
            onClick={() => {
              if (state === "playing") {
                window.speechSynthesis.pause();
                setState("paused");
              } else {
                window.speechSynthesis.resume();
                setState("playing");
              }
            }}
          >
            {state === "playing" ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
            {state === "playing" ? "Pause" : "Resume"}
          </button>
          <button
            type="button"
            className="article-listen__stop"
            aria-label="Stop"
            onClick={() => {
              run.current += 1;
              window.speechSynthesis.cancel();
              setState("idle");
            }}
          >
            <Square size={13} aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}

/** GA4 "view_article" once per article. */
export function ArticleViewTracker({ slug, title, category }) {
  useEffect(() => {
    trackBlogEvent("view_article", { item_id: slug, article_title: title, article_category: category });
  }, [slug, title, category]);
  return null;
}
