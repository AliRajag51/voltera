"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Gift, Lock, Percent, Truck } from "lucide-react";
import { useCatalog } from "@/context/CatalogContext";
import { DAYS, GIFTS, countdown, dayAt, opensAt, simulate } from "./gifts";
import s from "./christmas.module.css";

/*
 * DRAFT of the Christmas campaign for the home page: the hero, where the
 * day's gift is unwrapped, and the nine gifts below it. A small switch, only
 * on this admin page, shows any day without waiting for it.
 */

const money = (value) => `$${value.toFixed(2)}`;
const dateLabel = (gift) => `December ${gift.date}`;

/** What the gift is worth today, from the live catalogue. */
function useDeal(gift) {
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

function Countdown({ to, now, label, dark = false }) {
  return (
    <div className={`${s.timer} ${dark ? s.timerDark : ""}`} role="timer" aria-label={label}>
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

function Box({ gift, wrap, open, sizes, vialSizes }) {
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

function Hero({ phase, gift, now, opened, onOpen }) {
  const deal = useDeal(gift);
  const open = opened && Boolean(gift);

  let chip = "December 17 to 25";
  let title = ["Nine days.", "Nine mystery gifts."];
  let text =
    "A new gift unlocks every night at midnight Central Time. Come back each day to unwrap it.";
  if (phase === "live") {
    chip = `Day ${gift.day} of ${DAYS} · ${dateLabel(gift)}`;
    title = open ? [gift.name, deal.line] : ["Today's gift is", "ready to unwrap"];
    text = open
      ? (gift.note ?? "Today only. The price goes back up at midnight Central Time.")
      : "It stays a mystery until you open it, and it's gone at midnight Central Time.";
  } else if (phase === "after") {
    title = ["Merry Christmas", "from Voltera"];
    text = "All nine gifts have been opened. Thank you for spending December with us.";
  }

  return (
    <section
      aria-labelledby="hero-heading"
      className="voltera-floating-hero text-primary-dark relative isolate w-full overflow-hidden"
    >
      <div
        className={`mx-auto w-full max-w-7xl px-4 pt-[92px] pb-16 sm:px-6 sm:pt-28 lg:min-h-[clamp(34rem,41vw,44rem)] lg:px-8 lg:pt-20 lg:pb-24 ${s.layout}`}
      >
        <div className={s.words}>
          <p className={s.chip}>
            <Gift size={16} strokeWidth={2} aria-hidden="true" />
            {chip}
          </p>

          {/* The key replays the entrance when the gift is opened. */}
          <div key={`${phase}${gift?.day}${open}`} className={s.copy} aria-live="polite">
            <h1
              id="hero-heading"
              className="font-heading text-[clamp(2.1rem,9.4vw,4rem)] leading-[1.06] font-semibold tracking-[-0.04em] text-balance lg:text-[clamp(2.7rem,4.4vw,4rem)]"
            >
              <span className="block">{title[0]}</span>
              <span className="hero-gradient-text block">{title[1]}</span>
            </h1>

            {open && deal.now && (
              <p className={s.price}>
                <strong>{money(deal.now)}</strong>
                <s aria-label={`Regular price ${money(deal.was)}`}>{money(deal.was)}</s>
              </p>
            )}

            <p className="text-primary-dark/80 mt-4 max-w-[44ch] text-base leading-[1.6] sm:text-lg">
              {text}
            </p>
          </div>
        </div>

        {/* On phones the gift sits between the words and the button, so it
            is on screen when it opens. */}
        <div className={s.actions}>
          <div className="flex flex-wrap gap-3 sm:gap-4">
            {phase === "live" && !open ? (
              <button type="button" onClick={onOpen} className={`hero-btn ${s.goldButton}`}>
                <Gift size={19} strokeWidth={2} aria-hidden="true" />
                Unwrap today&apos;s gift
              </button>
            ) : (
              <Link
                href={open ? deal.href : "/shop"}
                className={`hero-btn hero-btn-navy ${s.button}`}
              >
                {open ? "Shop today's gift" : "Shop Peptides"}
                <ArrowUpRight size={18} strokeWidth={2.2} aria-hidden="true" />
              </Link>
            )}
            {phase !== "after" && (
              <a href="#nine-gifts" className={`hero-btn hero-btn-outline ${s.button}`}>
                See all nine days
              </a>
            )}
          </div>

          {phase !== "after" && (
            <Countdown
              now={now}
              to={phase === "before" ? opensAt(1) : opensAt(gift.day + 1)}
              label={phase === "before" ? "First gift unlocks in" : "Today's gift ends in"}
            />
          )}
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

          {open && (
            <span className={s.sparks} aria-hidden="true">
              {SPARKS.map((style, i) => (
                <i key={i} style={style} />
              ))}
            </span>
          )}
        </div>
      </div>

      <svg className={s.drifts} viewBox="0 0 1440 170" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 74C210 18 400 34 640 70s520 44 800-28v128H0z" fill="#d9e8f5" />
        <path d="M0 104c260-46 470-18 700 8s480 20 740-38v96H0z" fill="#eef5fb" />
        <path d="M0 138c300-40 540-12 760 4s440 4 680-34v62H0z" fill="#fff" />
      </svg>
    </section>
  );
}

const BULBS = Array.from({ length: 25 }, (_, i) => i);
const BULB_COLORS = ["#ffd979", "#ff5a5f", "#ffd979", "#5fd08f", "#ffd979", "#8fd0ff"];

/** A string of lights along the top edge of the panel. */
function Lights() {
  return (
    <span className={s.lights} aria-hidden="true">
      {BULBS.map((i) => (
        <span key={i} style={{ "--c": BULB_COLORS[i % BULB_COLORS.length], "--t": `${(i % 7) * -0.6}s` }} />
      ))}
    </span>
  );
}

function Tile({ gift, status, opened, onOpen, wait }) {
  const ref = useRef(null);
  const deal = useDeal(gift);
  const last = gift.day === DAYS;
  const revealed = status === "ended" || (status === "today" && opened);

  function press() {
    if (status === "today") return onOpen();
    // Locked: the box shakes and stays shut.
    ref.current?.animate(
      [0, -5, 5, -4, 4, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      { duration: 380, easing: "ease-in-out" },
    );
  }

  const content = (
    <>
      <span className={s.tileDay}>{last ? "Christmas Day" : `Dec ${gift.date}`}</span>
      <span ref={ref} className={s.tileBox}>
        <Box gift={gift} wrap={gift.wrap} open={revealed} sizes="230px" vialSizes="90px" />
        {status === "locked" && <span className={s.question}>?</span>}
      </span>
      <span className={s.tileText}>
        <b>
          {revealed
            ? gift.name
            : status === "today"
              ? "Tap to unwrap"
              : last
                ? "The biggest gift"
                : "Mystery gift"}
        </b>
        <small>
          {revealed && deal.line.replace(" today", "")}
          {status === "today" && !opened && "Today only"}
          {status === "locked" && (
            <>
              <Lock size={12} strokeWidth={2.2} aria-hidden="true" className={s.lock} />
              {wait === 1 ? "Unlocks tonight" : `Unlocks in ${wait} days`}
            </>
          )}
        </small>
      </span>
      {status !== "locked" && (
        <span className={s.status}>{status === "today" ? "Today" : "Ended"}</span>
      )}
    </>
  );

  const className = `${s.tile} ${s[status]} ${last ? s.last : ""}`;
  if (status === "ended") return <li className={className}>{content}</li>;
  return (
    <li className={className}>
      {status === "today" && opened ? (
        <Link href={deal.href} className={s.hit}>
          {content}
        </Link>
      ) : (
        <button type="button" onClick={press} className={s.hit}>
          {content}
        </button>
      )}
    </li>
  );
}

function NineGifts({ day, now, opened, onOpen }) {
  const next = day < DAYS ? day + 1 : null;
  return (
    <section id="nine-gifts" aria-labelledby="nine-gifts-heading" className={s.section}>
      <div className={s.panel}>
        <Lights />
        <div className={s.head}>
          <div>
            <h2 id="nine-gifts-heading">Nine days of mystery gifts</h2>
            <p>
              One unlocks every night at midnight Central Time and lasts 24 hours. Miss it, and it&apos;s
              gone.
            </p>
          </div>
          {next && (
            <Countdown
              dark
              now={now}
              to={opensAt(next)}
              label={next === 1 ? "First gift unlocks in" : "Next gift unlocks in"}
            />
          )}
        </div>

        <ol className={s.grid}>
          {GIFTS.map((gift) => (
            <Tile
              key={gift.day}
              gift={gift}
              wait={Math.ceil((opensAt(gift.day) - now) / 86_400_000)}
              status={gift.day < day ? "ended" : gift.day === day ? "today" : "locked"}
              opened={opened}
              onOpen={onOpen}
            />
          ))}
        </ol>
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
  const [opened, setOpened] = useState(false);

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

  // A new day arrives wrapped.
  useEffect(() => setOpened(false), [day]);

  return (
    <>
      <Hero phase={phase} gift={gift} now={now} opened={opened} onOpen={() => setOpened(true)} />
      <NineGifts day={day} now={now} opened={opened} onOpen={() => setOpened(true)} />
      <DaySwitch
        value={view}
        onChange={(id) => {
          setView(id);
          setOpened(false);
        }}
      />
    </>
  );
}
