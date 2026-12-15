"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, FlaskConical, Gift as GiftIcon, Percent, Truck } from "lucide-react";
import AnimatedIcon from "@/components/AnimatedIcon";
import TestingBadge from "@/components/TestingBadge";
import { useCatalog } from "@/context/CatalogContext";
import { DAYS, GIFTS, countdown, dayAt, opensAt, simulate } from "./gifts";
import s from "./christmas.module.css";

/*
 * DRAFT of the Christmas campaign for the home page: the gift scene in the
 * hero, where the day's gift is unwrapped, and below it the nine days as one
 * card to flip through. A small switch, only on this admin page, shows any day
 * without waiting for it.
 */

const money = (value) => `$${value.toFixed(2)}`;

/** What the gift is worth today, from the live catalogue. */
export function useDeal(gift) {
  const { getProductBySlug } = useCatalog();
  if (!gift) return null;
  const product = gift.slug ? getProductBySlug(gift.slug) : null;
  const variant = product?.variants.find((v) => v.label?.toLowerCase() === gift.strength);
  const was = Number(variant?.price) || null;
  return {
    line: gift.deal ?? `${gift.percent}% off`,
    was,
    now: was && gift.percent ? Math.round(was * (100 - gift.percent)) / 100 : null,
    href: product ? `/products/${product.slug}` : "/shop",
  };
}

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

/** "25% off $48.74 $64.99" */
export function Deal({ deal, ended = false }) {
  return (
    <p className={s.deal}>
      {ended ? deal.line.replace(" today", "") : deal.line}
      {deal.now && (
        <span>
          {money(deal.now)} <s>{money(deal.was)}</s>
        </span>
      )}
    </p>
  );
}

/** The restrictions on one gift, in small print under its offer. */
export function Terms({ gift }) {
  return (
    <ul className={s.terms} aria-label="Offer restrictions">
      <li>December {gift.date} only, until midnight Central</li>
      {gift.terms.map((term) => (
        <li key={term}>{term}</li>
      ))}
    </ul>
  );
}

const TICKET_ICONS = { truck: Truck, percent: Percent };

/** What rises out of the box: one vial, three for the last gift, or a card. */
function Contents({ gift, sizes }) {
  if (gift.ticket) {
    const [icon, big, small] = gift.ticket;
    const Icon = TICKET_ICONS[icon];
    return (
      <span className={s.ticket}>
        <Icon aria-hidden="true" strokeWidth={1.8} />
        <b>{big}</b>
        <small>{small}</small>
      </span>
    );
  }
  return (
    <span className={`${s.vials} ${gift.art.length > 1 ? s.vialsMany : ""}`}>
      {gift.art.map((src) => (
        <Image key={src} src={src} alt="" width={444} height={916} sizes={sizes} />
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

export function Box({ gift, wrap, open, sizes, vialSizes }) {
  return (
    <span className={s.box}>
      {open ? (
        <>
          <Layer name={`${wrap}-body`} sizes={sizes} />
          <span className={s.contents}>
            <Contents gift={gift} sizes={vialSizes} />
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
function MainGift({ gift, open }) {
  const sizes = "(min-width: 1024px) 480px, 320px";
  return (
    <span className={`${s.box} ${open ? s.boxOpen : ""}`}>
      <Layer name="navy-body" sizes={sizes} loading="eager" className={s.whenOpen} />
      {open && (
        <span className={s.contents}>
          <Contents gift={gift} sizes="260px" />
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

function Hero({ phase, gift, now, opened, onOpen }) {
  const deal = useDeal(gift);
  const open = opened && Boolean(gift);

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

          {phase === "live" && !open ? (
            <button
              type="button"
              onClick={onOpen}
              className={`${s.main} ${s.mainReady}`}
              aria-label="Unwrap today's gift"
            >
              <MainGift gift={gift} open={false} />
            </button>
          ) : (
            <span className={s.main}>
              <MainGift gift={gift} open={open} />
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
              First gift unlocks in{" "}
              <b>{countdown(opensAt(1) - now).map(([value]) => value).join(":")}</b>
            </p>
          )}
          {open && (
            <Link href={deal.href} className={`${s.caption} ${s.captionOpen}`}>
              <span>
                {gift.name}, {deal.line}
              </span>
              {deal.now && (
                <b>
                  {money(deal.now)} <s>{money(deal.was)}</s>
                </b>
              )}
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
function GiftCard({ gift, status, offset, now, opened, onOpen }) {
  const deal = useDeal(gift);
  const last = gift.day === DAYS;
  const wrapped = status !== "locked" && !opened;
  const revealed = status !== "locked" && !wrapped;
  const date = last ? "Christmas Day" : `December ${gift.date}`;
  const closes = opensAt(gift.day + 1);
  const picture = (
    <>
      <Box gift={gift} wrap={gift.wrap} open={revealed} sizes="(min-width: 768px) 400px, 260px" vialSizes="160px" />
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
          <button type="button" onClick={onOpen} className={s.cardBox} aria-label={status === "today" ? "Open today's gift" : `Open the ${date} gift`} tabIndex={-1}>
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
            <h3>{gift.day === 1 ? "The first gift is almost here" : "Come back tomorrow"}</h3>
            <p>
              {last
                ? "The biggest gift of all opens on Christmas Day. It stays a secret until midnight."
                : "What's inside stays a secret until midnight Central Time."}
            </p>
            <Countdown now={now} to={opensAt(gift.day)} label="Unlocks in" />
          </>
        )}

        {wrapped && status === "ended" && (
          <>
            <h3>See what was inside</h3>
            <p>This gift has ended, but you can still open it and take a look.</p>
            <button type="button" onClick={onOpen} className={`${s.action} snow-cap`}>
              <GiftIcon size={19} strokeWidth={2} aria-hidden="true" />
              Open this gift
            </button>
          </>
        )}

        {wrapped && status === "today" && (
          <>
            <h3>Today&apos;s gift is here</h3>
            <p>It&apos;s yours for today only. Open it and see what&apos;s inside.</p>
            <button type="button" onClick={onOpen} className={`${s.action} snow-cap`}>
              <GiftIcon size={19} strokeWidth={2} aria-hidden="true" />
              Open today&apos;s gift
            </button>
            <Countdown now={now} to={closes} label="Ends in" />
          </>
        )}

        {revealed && (
          <>
            <h3>{gift.name}</h3>
            <Deal deal={deal} ended={status === "ended"} />
            {status === "today" ? (
              <>
                {gift.note && <p>{gift.note}</p>}
                <Link href={deal.href} className={`${s.action} snow-cap`}>
                  {gift.slug ? "Shop this gift" : "Shop now"}
                  <ArrowUpRight size={19} strokeWidth={2.2} aria-hidden="true" />
                </Link>
                <Countdown now={now} to={closes} label="Ends in" />
              </>
            ) : (
              <p>This gift has ended.</p>
            )}
            <Terms gift={gift} />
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
function Deck({ day, now, opened, onOpen }) {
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
        aria-label="Mystery gifts, one day at a time"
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
            status={statusOf(gift.day)}
            offset={gift.day - shown}
            now={now}
            opened={opened.includes(gift.day)}
            onOpen={() => onOpen(gift.day)}
          />
        ))}
        <button type="button" aria-label="Previous gift" className={`${s.arrow} ${s.arrowBack}`} disabled={shown === 1} onClick={() => go(shown - 1)}>
          <ChevronLeft size={26} aria-hidden="true" />
        </button>
        <button type="button" aria-label="Next gift" className={`${s.arrow} ${s.arrowOn}`} disabled={shown === furthest} onClick={() => go(shown + 1)}>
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

export function NineGifts({ day, now, opened, onOpen }) {
  return (
    <section id="nine-gifts" aria-labelledby="nine-gifts-heading" className={s.section}>
      <div className={s.panel}>
        <Lights />
        <div className={s.head}>
          <h2 id="nine-gifts-heading">Nine days of mystery gifts</h2>
          <p>A new one unlocks every night at midnight Central Time and lasts 24 hours.</p>
        </div>
        {/* A new day starts on its own card. */}
        <Deck key={day} day={day} now={now} opened={opened} onOpen={onOpen} />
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
          <p>Preview any day. These offers are samples, not real discounts.</p>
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

export default function Christmas({ serverNow }) {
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
  const gift = phase === "live" ? GIFTS[day - 1] : null;

  return (
    <>
      <Hero phase={phase} gift={gift} now={now} opened={opened.includes(day)} onOpen={() => open(day)} />
      <NineGifts day={day} now={now} opened={opened} onOpen={open} />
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
