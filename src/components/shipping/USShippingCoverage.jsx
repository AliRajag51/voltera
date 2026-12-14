"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import usa from "@/data/us-map-data.json";

/* Dispatch origin for Voltera Sciences. */
const origin = {
  city: "Houston",
  state: "TX",
  label: "Houston, TX",
  region: "Texas origin",
  x: 465,
  y: 428,
};

const stateNames = {
  AL: "Alabama",
  AR: "Arkansas",
  AZ: "Arizona",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DC: "District of Columbia",
  DE: "Delaware",
  FL: "Florida",
  GA: "Georgia",
  IA: "Iowa",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  MA: "Massachusetts",
  MD: "Maryland",
  ME: "Maine",
  MI: "Michigan",
  MN: "Minnesota",
  MO: "Missouri",
  MS: "Mississippi",
  MT: "Montana",
  NC: "North Carolina",
  ND: "North Dakota",
  NE: "Nebraska",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NV: "Nevada",
  NY: "New York",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VA: "Virginia",
  VT: "Vermont",
  WA: "Washington",
  WI: "Wisconsin",
  WV: "West Virginia",
  WY: "Wyoming",
};

/* Transit window out of Houston, by state. Band 2 is the default. */
const bandOverrides = {
  TX: 1,
  LA: 1,
  OK: 1,
  AR: 1,
  MS: 1,
  ME: 3,
};

const bandCopy = {
  1: {
    label: "Next business day",
    unit: "business day",
    service: "Ground courier",
  },
  2: {
    label: "2 business days",
    unit: "business days",
    service: "Two-day air",
  },
  3: {
    label: "3 business days",
    unit: "business days",
    service: "Ground & air",
  },
};

/* Keep the map on the Voltera navy palette. */
const bandFill = {
  1: "#152e4d",
  2: "#4d74a0",
  3: "#aec6dc",
};

const hubCities = [
  { name: "Seattle", x: 124.3, y: 51.6, anchor: "start" },
  { name: "Los Angeles", x: 115.5, y: 314.8, anchor: "start" },
  { name: "Denver", x: 328.9, y: 240.9, anchor: "start" },
  { name: "Chicago", x: 575.2, y: 201.2, anchor: "start" },
  { name: "New York", x: 768.3, y: 192.4, anchor: "end" },
  { name: "Atlanta", x: 639.2, y: 349.8, anchor: "start" },
  { name: "Miami", x: 728.9, y: 488.6, anchor: "start" },
];

function bandOf(id) {
  return bandOverrides[id] ?? 2;
}

function curvedRoute(city) {
  const dx = city.x - origin.x;
  const dy = city.y - origin.y;
  const distance = Math.hypot(dx, dy) || 1;
  const bend = Math.min(68, distance * 0.18);

  const mx = (origin.x + city.x) / 2;
  const my = (origin.y + city.y) / 2;

  return `M ${origin.x} ${origin.y} Q ${mx - (dy / distance) * bend} ${
    my + (dx / distance) * bend
  } ${city.x} ${city.y}`;
}

/* The client's figure: a little over the two-day service, to be safe. */
const averageDays = "2.2";

export default function USShippingCoverage() {
  const [activeState, setActiveState] = useState(null);

  const active = activeState
    ? {
        id: activeState,
        name: stateNames[activeState] || activeState,
        band: bandOf(activeState),
      }
    : null;

  return (
    <section
      id="shipping-coverage"
      aria-labelledby="shipping-coverage-title"
      className="relative isolate w-full overflow-hidden bg-[linear-gradient(180deg,var(--navy-wash)_0%,#ffffff_30%,var(--mist-light)_100%)] px-4 py-14 sm:px-6 md:py-20 lg:px-8"
    >
      <div className="relative z-10 mx-auto max-w-7xl">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-6">
          <div>
            <h2
              id="shipping-coverage-title"
              className="section-heading m-0 max-w-[19ch] text-pretty"
            >
              Out of Texas,{" "}
              <span className="text-secondary">into your lab.</span>
            </h2>

            <p className="text-muted mt-5 max-w-[46ch] text-[16px] leading-[1.65] text-pretty">
              Every order leaves {origin.label} on the same working day it is
              placed. Hover any state to see the transit window it actually
              gets.
            </p>
          </div>

          <Link
            href="/shop"
            className="bg-primary hover:bg-primary-light group inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-7 text-center font-sans text-[12px] font-semibold tracking-[0.18em] text-white uppercase transition-[background-color,translate] duration-300 hover:-translate-y-[3px] lg:h-[52px] lg:w-auto"
          >
            See my state
            <ArrowRight
              size={16}
              aria-hidden="true"
              className="shrink-0 transition-transform duration-300 group-hover:translate-x-1"
            />
          </Link>
        </div>

        <div className="border-primary/10 mt-10 overflow-clip rounded-[24px] border bg-[linear-gradient(160deg,#ffffff,var(--mist-light))] shadow-[0_15px_50px_rgba(1,17,59,0.08)] sm:rounded-[28px]">
          <div className="p-[clamp(18px,2.4vw,32px)]">
            {/* Desktop: the card sits beside the map, so it never covers a state. */}
            <div className="mx-auto max-w-[1215px] lg:flex lg:items-center lg:gap-8">
              <div className="lg:min-w-0 lg:flex-1">
                <svg
                  viewBox="0 0 900 540"
                  role="img"
                  preserveAspectRatio="xMidYMid meet"
                  aria-label={`Map of the United States, shaded by delivery window from ${origin.label}: next day across the south-central states, two business days across most of the country, and three days for Maine.`}
                  className="block h-auto w-full"
                >
                  <g>
                    {usa.states.map((state) => {
                      const name = stateNames[state.id] || state.id;
                      const band = bandOf(state.id);
                      const isActive = activeState === state.id;

                      return (
                        <path
                          key={state.id}
                          d={state.d}
                          data-state={name}
                          data-band={band}
                          tabIndex={0}
                          role="button"
                          aria-label={`${name}: ${bandCopy[band].label} from ${origin.label}`}
                          fill={isActive ? "#ca8b30" : bandFill[band]}
                          stroke={isActive ? "#ca8b30" : "#ffffff"}
                          strokeWidth="0.7"
                          strokeLinejoin="round"
                          className="cursor-pointer transition-[fill,stroke] duration-200 outline-none motion-reduce:transition-none"
                          onMouseEnter={() => setActiveState(state.id)}
                          onMouseLeave={() => setActiveState(null)}
                          onFocus={() => setActiveState(state.id)}
                          onBlur={() => setActiveState(null)}
                        >
                          <title>{`${name} — ${bandCopy[band].label}`}</title>
                        </path>
                      );
                    })}
                  </g>

                  <g aria-hidden="true">
                    {hubCities.map((city) => (
                      <path
                        key={`route-${city.name}`}
                        d={curvedRoute(city)}
                        fill="none"
                        stroke="#2b4c74"
                        strokeWidth="1.35"
                        strokeLinecap="round"
                        opacity="0.42"
                      />
                    ))}

                    {hubCities.map((city) => (
                      <g key={city.name}>
                        <circle
                          cx={city.x}
                          cy={city.y}
                          r="3.4"
                          fill="#ffffff"
                          stroke="#2b4c74"
                          strokeWidth="1.6"
                        />

                        <text
                          x={city.anchor === "end" ? city.x - 9 : city.x + 9}
                          y={city.y + 4}
                          textAnchor={city.anchor}
                          fill="#152e4d"
                          opacity="0.72"
                          fontSize="11.5"
                          fontWeight="700"
                          className="pointer-events-none max-sm:text-[15px]"
                        >
                          {city.name}
                        </text>
                      </g>
                    ))}

                    <g>
                      <circle
                        cx={origin.x}
                        cy={origin.y}
                        r="12"
                        fill="none"
                        stroke="#2b4c74"
                        strokeWidth="1.2"
                        opacity="0.42"
                      />

                      <circle
                        cx={origin.x}
                        cy={origin.y}
                        r="7.5"
                        fill="#152e4d"
                        stroke="#eac46e"
                        strokeWidth="2.2"
                      />

                      <g>
                        <rect
                          x={origin.x - 91}
                          y={origin.y + 16}
                          width="146"
                          height="46"
                          rx="14"
                          fill="rgba(255,255,255,0.94)"
                          stroke="rgba(21,46,77,0.2)"
                        />

                        <text
                          x={origin.x - 77}
                          y={origin.y + 34}
                          fill="#152e4d"
                          fontSize="12.5"
                          fontWeight="700"
                        >
                          {origin.region}
                        </text>

                        <text
                          x={origin.x - 77}
                          y={origin.y + 51}
                          fill="#5b6773"
                          fontSize="11"
                          fontWeight="600"
                        >
                          tracked dispatch point
                        </text>
                      </g>
                    </g>
                  </g>
                </svg>
              </div>

              <div
                aria-live="polite"
                className="border-primary/10 mt-6 w-full rounded-[20px] border bg-white/90 px-6 pt-[22px] pb-5 shadow-[0_15px_40px_rgba(1,17,59,0.08)] backdrop-blur-[16px] lg:mt-0 lg:w-[288px] lg:shrink-0"
              >
                <p className="text-muted m-0 font-sans text-[11px] font-semibold tracking-[0.12em] uppercase">
                  {active ? bandCopy[active.band].label : "Nationwide"}
                </p>

                <p className="mt-3.5 flex items-end gap-2.5">
                  <span className="font-heading text-primary text-[clamp(40px,4vw,64px)] leading-none font-bold tracking-[-0.035em] tabular-nums">
                    {active ? active.band : averageDays}
                  </span>

                  <span className="font-heading text-secondary pb-2 text-base font-bold">
                    {active ? bandCopy[active.band].unit : "business days avg"}
                  </span>
                </p>

                <p className="font-heading text-primary mt-3 text-[19px] font-bold tracking-[-0.03em]">
                  {active ? active.name : "All 50 states"}
                </p>

                <p className="text-muted mt-2 text-[14px] leading-[1.55]">
                  {active
                    ? `Free standard dispatch from ${origin.label}, tracked end to end.`
                    : `Hover a state to see the transit window it gets from ${origin.label}.`}
                </p>

                <dl className="border-primary/10 mt-[18px] flex flex-col gap-2.5 border-t pt-4">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted text-[13px] font-semibold">
                      Service
                    </dt>
                    <dd className="font-heading text-primary m-0 text-[14px] font-bold">
                      {active ? bandCopy[active.band].service : "Ground & air"}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted text-[13px] font-semibold">
                      Origin
                    </dt>
                    <dd className="font-heading text-primary m-0 text-[14px] font-bold">
                      {origin.label}
                    </dd>
                  </div>
                </dl>

                <p className="text-muted m-0 mt-3 text-[11px] leading-[1.5]">
                  Business days are Monday to Friday, excluding holidays.
                  Transit times are estimates and not guaranteed.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <p className="text-muted m-0 font-sans text-[11px] font-semibold tracking-[0.12em] uppercase">
                Delivery from {origin.label}
              </p>

              <ul className="flex flex-wrap gap-2.5">
                {[1, 2, 3].map((band) => (
                  <li
                    key={band}
                    className="border-primary/15 flex items-center gap-[7px] rounded-full border bg-white/85 px-3.5 py-2"
                  >
                    <span
                      aria-hidden="true"
                      className="block size-[10px] shrink-0 rounded-[3px]"
                      style={{ background: bandFill[band] }}
                    />

                    <span className="text-primary text-[12.5px] font-bold">
                      {bandCopy[band].label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
