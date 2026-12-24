"use client";

import { useEffect, useRef, useState } from "react";
import { useCatalog } from "@/context/CatalogContext";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, FlaskConical, Gift as GiftIcon } from "lucide-react";
import AnimatedIcon from "@/components/AnimatedIcon";
import TestingBadge from "@/components/TestingBadge";
import { useCampaignLinks } from "@/app/christmas/draft";
import { DAYS, GIFTS, countdown, dayAt, opensAt, simulate } from "./gifts";
import s from "./christmas.module.css";

/*
 * The Countdown to Christmas: the nine days as one card to flip through, and
 * the pieces the sales page shares with it. What is in each box comes from the
 * server as `drops` ({ day: [items] }), for the days that have opened only.
 *
 * The default export is the administrators' preview: the gift scene in the hero
 * and a small switch that shows any day without waiting for it.
 */

const money = (value) => `$${value.toFixed(2)}`;

export function Countdown({ to, now, label }) {
  return (
    <div className={s.timer} role="timer" aria-label={label}>
      <span className={s.timerLabel}>{label}</span>
      <span className={s.timerCells}>
        {countdown(to - now).map(([value, unit]) => (
          <span key={unit} className={s.cell}>
            <b>{value}</b>
            <small>{unit}</small>
          </span>
        ))}
      </span>
    </div>
  );
}

/** "62% off, was $65.99, now $25.00" */
export function Deal({ item }) {
  return (
    <p className={s.deal}>
      <span className={s.percent}>{item.percent}% off</span>{" "}
      <s>
        <span className="sr-only">Regular price </span>
        {money(item.retail)}
      </s>{" "}
      <b>
        <span className="sr-only">Daily Drop price </span>
        {money(item.price)}
      </b>
    </p>
  );
}

/** Several drops in one day: each with its price and its own link. */
export function DropList({ items, live = true }) {
  return (
    <ul className={s.dropList}>
      {items.map((item) => (
        <li key={item.name}>
          {live ? <Link href={item.href}>{item.name}</Link> : <span>{item.name}</span>}
          <Deal item={item} />
        </li>
      ))}
    </ul>
  );
}

/** How a Daily Drop works with the other offers, in small print. */
export function Terms() {
  // After the BOGO ends, the small print no longer mentions it.
  const { bogoEnded } = useCatalog();
  if (bogoEnded) {
    return (
      <ul className={s.terms} aria-label="Offer details">
        <li>Exclusive Daily Drop price, valid until midnight Central.</li>
        <li>Daily Drop pricing is locked in and excluded from coupon codes and bundle tier pricing.</li>
        <li>All other eligible products in your cart still qualify for coupon codes and bundle tier pricing.</li>
      </ul>
    );
  }
  return (
    <ul className={s.terms} aria-label="Offer details">
      <li>Exclusive Daily Drop price, valid until midnight Central.</li>
      <li>
        Daily Drop pricing is locked in and excluded from BOGO, coupon codes and bundle tier pricing.
      </li>
      <li>
        All other eligible products in your cart still qualify for BOGO, coupon codes and bundle tier
        pricing.
      </li>
    </ul>
  );
}

/** What rises out of the box: one vial, or up to three when there are more. */
function Contents({ items, sizes }) {
  const shown = items.slice(0, 3);
  return (
    <span className={`${s.vials} ${shown.length === 2 ? s.vialsTwo : shown.length > 1 ? s.vialsMany : ""}`}>
      {shown.map((item) => (
        <Image key={item.name} src={item.art} alt="" width={444} height={916} sizes={sizes} />
      ))}
    </span>
  );
}

/*
 * The gifts are 3D renders in public/assets-v/gift-boxes, one set per paper. Every
 * picture in a set has the same frame, so they stack exactly: the open box,
 * then what is inside it, then its front wall; "closed" is the whole gift.
 */
function Layer({ name, sizes, className = "", ...rest }) {
  return (
    <Image
      src={`/assets-v/gift-boxes/${name}.webp`}
      alt=""
      width={1000}
      height={1060}
      sizes={sizes}
      className={`${s.layer} ${className}`}
      {...rest}
    />
  );
}

export function Box({ items, wrap, open, sizes, vialSizes }) {
  return (
    <span className={s.box}>
      {open ? (
        <>
          <Layer name={`${wrap}-body`} sizes={sizes} />
          <span className={s.contents}>
            <Contents items={items} sizes={vialSizes} />
          </span>
          <Layer name={`${wrap}-front`} sizes={sizes} />
        </>
      ) : (
        <Layer name={`${wrap}-closed`} sizes={sizes} />
      )}
    </span>
  );
}

/** Today's gift in the hero. Every picture is loaded up front, so the lid
    lifts off at once when it is opened. */
function MainGift({ items, open }) {
  const sizes = "(min-width: 1024px) 480px, 320px";
  return (
    <span className={`${s.box} ${open ? s.boxOpen : ""}`}>
      <Layer name="navy-body" sizes={sizes} loading="eager" className={s.whenOpen} />
      {open && (
        <span className={s.contents}>
          <Contents items={items} sizes="260px" />
        </span>
      )}
      <Layer name="navy-front" sizes={sizes} loading="eager" className={s.whenOpen} />
      <Layer name="navy-closed" sizes={sizes} priority className={s.whenClosed} />
      <Layer name="navy-lid" sizes={sizes} loading="eager" className={s.lid} />
    </span>
  );
}

// Fixed, so the server and the browser draw the same sparks.
const SPARKS = Array.from({ length: 22 }, (_, i) => {
  const angle = (-168 + i * 7.4) * (Math.PI / 180);
  const reach = 150 + ((i * 47) % 110);
  return {
    "--x": `${Math.round(Math.cos(angle) * reach)}px`,
    "--y": `${Math.round(Math.sin(angle) * reach)}px`,
    "--d": `${(i % 5) * 45}ms`,
    "--c": ["#eac46e", "#cf2a3c", "#2c7d57", "#7fb2de"][i % 4],
  };
});

// The words on the left are the live home page's own; only the scene beside
// them is for Christmas.
const trustPoints = [
  { value: "99%+", label: "Purity", icon: "/icons/content.json" },
  { value: "Same-Day", label: "Shipping", icon: "/icons/truck.json" },
  { value: "US Lab", label: "Tested", icon: "/icons/sterility.json" },
];

function Hero({ phase, items, now, opened, onOpen }) {
  const open = opened && Boolean(items);
  const item = items?.[0];

  return (
    <section
      aria-labelledby="hero-heading"
      className="voltera-floating-hero text-primary-dark relative isolate w-full overflow-hidden"
    >
      <div className="mx-auto grid w-full max-w-7xl items-center gap-3 px-4 pt-[84px] pb-24 sm:gap-5 sm:px-6 sm:pt-28 lg:min-h-[clamp(37rem,47vw,47rem)] lg:grid-cols-[minmax(0,1.06fr)_minmax(0,1fr)] lg:gap-8 lg:px-8 lg:pt-20 lg:pb-24">
        <div className="hero-copy relative z-[2] w-full max-w-[640px] min-w-0">
          <TestingBadge className="mb-4 sm:mb-6" />

          <h1
            id="hero-heading"
            data-hero-heading
            className="font-heading text-[clamp(1.6rem,9vw,4.1rem)] leading-[1.06] font-semibold tracking-[-0.04em] lg:text-[clamp(2.65rem,4.5vw,4.1rem)]"
          >
            <span className="block whitespace-nowrap">Purity Verified</span>
            <span className="hero-gradient-text block whitespace-nowrap">
              Research Peptides
            </span>
          </h1>

          <p
            data-hero-description
            className="text-primary-dark/80 mt-3 max-w-[46ch] text-base leading-[1.55] sm:mt-5 sm:text-lg sm:leading-[1.6] lg:text-[22px]"
          >
            Uncompromising standards. Independently tested by accredited US
            laboratories. A COA for every batch.
          </p>

          <div
            data-hero-buttons
            className="mt-5 grid grid-cols-2 gap-3 sm:mt-7 sm:flex sm:gap-4"
          >
            <Link
              href="/shop"
              className="hero-btn hero-btn-navy inline-flex h-12 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-bold whitespace-nowrap min-[360px]:text-[15px] sm:h-14 sm:gap-3 sm:px-8 sm:text-base"
            >
              Shop Peptides
              <ArrowUpRight
                size={18}
                strokeWidth={2.2}
                aria-hidden="true"
                className="shrink-0"
              />
            </Link>
            <Link
              href="/coa"
              className="hero-btn hero-btn-outline inline-flex h-12 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-bold whitespace-nowrap min-[360px]:text-[15px] sm:h-14 sm:gap-3 sm:px-8 sm:text-base"
            >
              View COA
              <ArrowUpRight
                size={18}
                strokeWidth={2.2}
                aria-hidden="true"
                className="shrink-0"
              />
            </Link>
          </div>

          <ul
            aria-label="Product and shipping standards"
            className="hero-facts mt-5 grid max-w-[35rem] grid-cols-[0.8fr_1.2fr_1fr]"
          >
            {trustPoints.map(({ value, label, icon }) => (
              <li
                key={label}
                className="flex min-w-0 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3"
              >
                <AnimatedIcon
                  src={icon}
                  className="block size-8 shrink-0 sm:size-9 xl:size-11"
                />
                <span className="min-w-0">
                  <strong className="font-heading text-primary block text-[15px] leading-tight font-bold tracking-[-0.02em] whitespace-nowrap sm:text-[17px] xl:text-xl">
                    {value}
                  </strong>{" "}
                  <span className="text-primary-dark/80 block text-sm leading-snug">
                    {label}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className={s.stage}>
          <Image
            src="/assets-v/christmas-tree.webp"
            alt=""
            width={560}
            height={840}
            priority
            sizes="(min-width: 1024px) 420px, 60vw"
            className={s.tree}
          />
          <span className={`${s.glow} ${open ? s.glowOn : ""}`} />
          <Layer name="side-red" sizes="(min-width: 1024px) 340px, 240px" className={s.sideLeft} />
          <Layer name="side-green" sizes="(min-width: 1024px) 340px, 240px" className={s.sideRight} />

          {phase === "live" && items && !open ? (
            <button
              type="button"
              onClick={onOpen}
              className={`${s.main} ${s.mainReady}`}
              aria-label="Reveal Today's Drop"
            >
              <MainGift items={items} open={false} />
            </button>
          ) : (
            <span className={s.main}>
              <MainGift items={items} open={open} />
            </span>
          )}

          {/* Snow banked against the gifts, so they stand in it. */}
          <Image src="/assets-v/snow-bank.webp" alt="" width={1400} height={220} sizes="760px" className={s.bank} />

          {open && (
            <span className={s.sparks} aria-hidden="true">
              {SPARKS.map((style, i) => (
                <i key={i} style={style} />
              ))}
            </span>
          )}

          {phase === "before" && (
            <p className={s.caption}>
              First drop unlocks in{" "}
              <b>{countdown(opensAt(1) - now).map(([value]) => value).join(":")}</b>
            </p>
          )}
          {open && (
            <Link href={item.href} className={`${s.caption} ${s.captionOpen}`}>
              <span>
                {item.name}, {item.percent}% off
              </span>
              <b>
                {money(item.price)} <s>{money(item.retail)}</s>
              </b>
              <ArrowUpRight size={18} strokeWidth={2.2} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      <Image
        src="/assets-v/snow-scene.webp"
        alt=""
        width={2880}
        height={700}
        priority
        sizes="(min-width: 1024px) 100vw, 1100px"
        className={s.field}
      />
      <span className={s.melt} aria-hidden="true" />
    </section>
  );
}

const BULBS = Array.from({ length: 25 }, (_, i) => i);
const BULB_COLORS = ["#ffd979", "#ff5a5f", "#ffd979", "#5fd08f", "#ffd979", "#8fd0ff"];

/** A string of lights along the top edge of the panel. */
export function Lights() {
  return (
    <span className={s.lights} aria-hidden="true">
      {BULBS.map((i) => (
        <span key={i} style={{ "--c": BULB_COLORS[i % BULB_COLORS.length], "--t": `${(i % 7) * -0.6}s` }} />
      ))}
    </span>
  );
}

/*
 * One day on the deck. Today's and the past ones are wrapped until they are
 * tapped, and tomorrow's stays a secret: it never names what is inside.
 */
function GiftCard({ gift, items, status, offset, now, opened, onOpen }) {
  const { sales: salesHref } = useCampaignLinks();
  const last = gift.day === DAYS;
  // Open, but not announced yet: the box stays shut.
  const waiting = status !== "locked" && !items;
  const wrapped = status !== "locked" && !waiting && !opened;
  const revealed = status !== "locked" && !waiting && !wrapped;
  const date = last ? "Christmas Day" : `December ${gift.date}`;
  const closes = opensAt(gift.day + 1);
  const picture = (
    <>
      <Box items={items} wrap={gift.wrap} open={revealed} sizes="(min-width: 768px) 400px, 260px" vialSizes="160px" />
      {status === "locked" && <span className={s.question}>?</span>}
    </>
  );

  return (
    <article
      className={`${s.card} ${s[status]}`}
      style={{ "--o": offset }}
      data-place={offset === 0 ? "front" : Math.abs(offset) === 1 ? "side" : "away"}
      inert={offset !== 0}
      aria-hidden={offset !== 0}
      aria-label={date}
    >
      <div className={s.view}>
        <Image src="/assets-v/snow-scene.webp" alt="" width={2880} height={700} sizes="1100px" className={s.viewSnow} />
        {wrapped ? (
          <button type="button" onClick={onOpen} className={s.cardBox} aria-label={status === "today" ? "Reveal Today's Drop" : `Reveal the ${date} drop`} tabIndex={-1}>
            {picture}
          </button>
        ) : (
          <span className={s.cardBox}>{picture}</span>
        )}
        <Image src="/assets-v/snow-bank.webp" alt="" width={1400} height={220} sizes="640px" className={s.viewBank} />
        {/* On every card, whatever is in the box. */}
        <span className={s.tag}>
          <FlaskConical size={20} strokeWidth={1.9} aria-hidden="true" />
          For research use only
        </span>
      </div>

      <div className={s.news}>
        <header className={s.cardTop}>
          <span>{date}</span>
          <span className={s.badge}>
            {status === "today" ? "Open now" : status === "ended" ? "Time's up" : "Locked"}
          </span>
        </header>

        {status === "locked" && (
          <>
            <h3>{gift.day === 1 ? "The first drop is almost here" : "Come back tomorrow"}</h3>
            <p>
              {last
                ? "The Grand Finale opens on Christmas Day. It stays a secret until midnight Central."
                : "What's inside stays a secret until midnight Central Time."}
            </p>
            <Countdown now={now} to={opensAt(gift.day)} label="Unlocks in" />
          </>
        )}

        {waiting && (
          <>
            <h3>{status === "today" ? "Today’s Drop is on its way" : "This drop has ended"}</h3>
            {status === "today" && <p>Check back soon to see what&apos;s inside.</p>}
          </>
        )}

        {wrapped && status === "ended" && (
          <>
            <h3>See what was inside</h3>
            <p>This drop has ended, but you can still take a look.</p>
            <button type="button" onClick={onOpen} className={`${s.action} snow-cap`}>
              <GiftIcon size={19} strokeWidth={2} aria-hidden="true" />
              Reveal this drop
            </button>
          </>
        )}

        {wrapped && status === "today" && (
          <>
            <h3>Today’s Drop is here.</h3>
            <p>Unwrap today’s exclusive offer and discover what’s inside.</p>
            <button type="button" onClick={onOpen} className={`${s.action} snow-cap`}>
              <GiftIcon size={19} strokeWidth={2} aria-hidden="true" />
              Reveal Today’s Drop
            </button>
            <Countdown now={now} to={closes} label="Ends in" />
          </>
        )}

        {revealed && (
          <>
            {items.length > 1 ? (
              <>
                <h3>{last ? "The Grand Finale" : "Today’s Drops"}</h3>
                <DropList items={items} live={status === "today"} />
              </>
            ) : (
              <>
                <h3>{items[0].name}</h3>
                <Deal item={items[0]} />
              </>
            )}
            {status === "today" ? (
              <>
                <Link href={items.length > 1 ? salesHref : items[0].href} className={`${s.action} snow-cap`}>
                  Shop Today’s Drop
                  <ArrowUpRight size={19} strokeWidth={2.2} aria-hidden="true" />
                </Link>
                <Countdown now={now} to={closes} label="Ends in" />
                <Terms />
              </>
            ) : (
              <p>This drop has ended.</p>
            )}
          </>
        )}
      </div>
    </article>
  );
}

/*
 * The nine days as one card to flip through: back for the gifts that have
 * been, forward one step only, to tomorrow. Arrows, the dates, a swipe and the
 * arrow keys all move it. Later days are not on the page at all.
 */
function Deck({ day, drops, now, opened, onOpen }) {
  const today = Math.max(1, Math.min(DAYS, day));
  const furthest = Math.max(1, Math.min(DAYS, day + 1));
  const [shown, setShown] = useState(today);
  const touch = useRef(null);
  const go = (to) => setShown(Math.max(1, Math.min(furthest, to)));
  const statusOf = (d) => (d < day ? "ended" : d === day ? "today" : "locked");

  return (
    <>
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Mystery offers, one day at a time"
        tabIndex={0}
        className={s.deck}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") go(shown - 1);
          else if (event.key === "ArrowRight") go(shown + 1);
          else return;
          event.preventDefault();
        }}
        onTouchStart={(event) => {
          touch.current = [event.touches[0].clientX, event.touches[0].clientY];
        }}
        onTouchEnd={(event) => {
          if (!touch.current) return;
          const x = event.changedTouches[0].clientX - touch.current[0];
          const y = event.changedTouches[0].clientY - touch.current[1];
          touch.current = null;
          if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y)) go(shown + (x < 0 ? 1 : -1));
        }}
      >
        {GIFTS.slice(0, furthest).map((gift) => (
          <GiftCard
            key={gift.day}
            gift={gift}
            items={drops[gift.day]}
            status={statusOf(gift.day)}
            offset={gift.day - shown}
            now={now}
            opened={opened.includes(gift.day)}
            onOpen={() => onOpen(gift.day)}
          />
        ))}
        <button type="button" aria-label="Previous drop" className={`${s.arrow} ${s.arrowBack}`} disabled={shown === 1} onClick={() => go(shown - 1)}>
          <ChevronLeft size={26} aria-hidden="true" />
        </button>
        <button type="button" aria-label="Next drop" className={`${s.arrow} ${s.arrowOn}`} disabled={shown === furthest} onClick={() => go(shown + 1)}>
          <ChevronRight size={26} aria-hidden="true" />
        </button>
      </div>

      <ol className={s.dates} aria-label="Days in December">
        {GIFTS.map((gift) => (
          <li key={gift.day}>
            <button
              type="button"
              aria-label={`December ${gift.date}`}
              aria-current={gift.day === shown ? "true" : undefined}
              data-status={statusOf(gift.day)}
              disabled={gift.day > furthest}
              onClick={() => go(gift.day)}
            >
              {gift.date}
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}

export function NineGifts({ day, drops, now, opened, onOpen }) {
  return (
    <section id="nine-gifts" aria-labelledby="nine-gifts-heading" className={s.section}>
      <div className={s.panel}>
        <Lights />
        <div className={s.head}>
          <h2 id="nine-gifts-heading">Countdown to Christmas</h2>
          <p>Nine days. Nine mystery offers. A new one unlocks every day at midnight Central.</p>
        </div>
        {/* A new day starts on its own card. */}
        <Deck key={day} day={day} drops={drops} now={now} opened={opened} onOpen={onOpen} />
        <p className={s.research}>
          <span>
            All products are for laboratory research use only. Not for human or animal consumption.
          </span>
        </p>
      </div>
    </section>
  );
}

/** Admin only: the whole page is. Shows any day, and wraps the gift again. */
function DaySwitch({ value, onChange }) {
  const [shown, setShown] = useState(false);
  const options = [
    ["live", "Right now"],
    [0, "Before"],
    ...GIFTS.map((gift) => [gift.day, `Dec ${gift.date}`]),
    [DAYS + 1, "After"],
  ];
  return (
    <div className={s.switch}>
      {shown && (
        <div className={s.switchPanel}>
          <p>Preview any day. Only administrators can see the days to come.</p>
          <div>
            {options.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      <button type="button" className={s.switchToggle} aria-expanded={shown} onClick={() => setShown(!shown)}>
        {shown ? "Hide preview days" : "Preview days"}
      </button>
    </div>
  );
}

export default function Christmas({ serverNow, drops }) {
  const [real, setReal] = useState(serverNow);
  const [view, setView] = useState(3);
  const [opened, setOpened] = useState([]); // the days unwrapped so far
  const open = (d) => setOpened((days) => [...days, d]);

  useEffect(() => {
    const tick = () => setReal(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const now = view === "live" ? real : simulate(real, view);
  const day = dayAt(now);
  const phase = day < 1 ? "before" : day > DAYS ? "after" : "live";
  const items = phase === "live" ? drops[day] : null;

  return (
    <>
      <Hero phase={phase} items={items} now={now} opened={opened.includes(day)} onOpen={() => open(day)} />
      <NineGifts day={day} drops={drops} now={now} opened={opened} onOpen={open} />
      <DaySwitch
        value={view}
        onChange={(id) => {
          setView(id);
          setOpened([]);
        }}
      />
    </>
  );
}
