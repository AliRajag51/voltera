"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import Image from "next/image";
import styles from "./ResearcherGate.module.css";

const STORAGE_KEY = "spectrum-researcher-verified-v1";
// Set on <html> before first paint by the inline script in app/layout.jsx
// when this browser has already accepted. CSS hides the gate on it.
export const VERIFIED_ATTR = "data-researcher";

const VIALS = [
  {
    name: "vls-3rt",
    side: "left",
    position: "16%",
    offset: "22%",
    tilt: "-16deg",
    delay: "-4s",
  },
  {
    name: "tesamorelin",
    side: "left",
    position: "28%",
    offset: "11%",
    tilt: "13deg",
    delay: "-1s",
  },
  {
    name: "vls-2trz",
    side: "right",
    position: "23%",
    offset: "18%",
    tilt: "17deg",
    delay: "-6s",
  },
  {
    name: "vls-1sm",
    side: "right",
    position: "64%",
    offset: "8%",
    tilt: "-12deg",
    delay: "-3s",
  },
];

export default function ResearcherGate() {
  // The server always renders the gate, so a new visitor never sees the page
  // behind it. A verified visitor never sees it either: CSS hides it before
  // paint (html[data-researcher="ok"]) and the effect below unmounts it.
  const [phase, setPhase] = useState("prompt");
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [researchConfirmed, setResearchConfirmed] = useState(false);
  const dialogRef = useRef(null);
  const firstCheckboxRef = useRef(null);
  const confirmedCount = Number(ageConfirmed) + Number(researchConfirmed);

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "accepted") {
        document.documentElement.setAttribute(VERIFIED_ATTR, "ok");
        setPhase("accepted");
        return;
      }
    } catch {}

    setPhase("prompt");
  }, []);

  useEffect(() => {
    if (phase !== "prompt") return;

    const dialog = dialogRef.current;
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    // Server-rendered open (non-modal); upgrade to a real modal so focus is
    // trapped and the page behind is inert.
    if (dialog.open && !dialog.matches(":modal")) dialog.close();
    if (!dialog.open) dialog.showModal();
    firstCheckboxRef.current?.focus({ preventScroll: true });

    return () => {
      dialog.close();
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, [phase]);

  function handleContinue(event) {
    event.preventDefault();
    if (confirmedCount !== 2) return;

    try {
      localStorage.setItem(STORAGE_KEY, "accepted");
    } catch {}

    document.documentElement.setAttribute(VERIFIED_ATTR, "ok");
    setPhase("accepted");
    window.dispatchEvent(new Event("researcher-gate:accepted"));
  }

  if (phase !== "prompt") return null;

  return (
    <dialog
      ref={dialogRef}
      open
      className={'researcher-gate ' + styles.gate}
      aria-labelledby="verification-title"
      aria-describedby="verification-description"
      onCancel={(event) => event.preventDefault()}
    >
      <div className={styles.stage}>
        <div aria-hidden="true" className={styles.art}>
          {VIALS.map(({ name, side, position, offset, tilt, delay }) => (
            <Image
              key={name}
              src={`/pngs/vials/${name}.png`}
              alt=""
              width={108}
              height={225}
              sizes="(min-width: 900px) 108px, 1px"
              className={styles.vial}
              style={{
                [side]: offset,
                top: position,
                "--tilt": tilt,
                animationDelay: delay,
              }}
            />
          ))}
        </div>

        <div className="relative mx-auto flex w-full max-w-[520px] flex-col items-center gap-5 sm:gap-6">
          <Image
            src="/assets-v/voltera-logo.png"
            alt="Voltera Sciences"
            width={140}
            height={105}
            priority
            className="h-auto w-26 sm:w-32"
          />

          <form onSubmit={handleContinue} className={styles.card}>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <span className="inline-flex items-center gap-1.5 text-ng-label font-semibold tracking-[0.11em] text-[#f1ca7d] uppercase">
                <ShieldCheck aria-hidden="true" size={15} />
                Research use only
              </span>
              <span aria-live="polite" className="text-ng-data text-slate-300">
                {confirmedCount} of 2 confirmed
              </span>
            </div>

            <h1
              id="verification-title"
              className="font-heading mt-4 text-[clamp(1.65rem,5vw,2.25rem)] leading-tight font-semibold tracking-[-0.035em]"
            >
              Researcher verification
            </h1>
            <p
              id="verification-description"
              className="mt-2 text-ng-body leading-relaxed text-slate-300"
            >
              Confirm your age and intended research use to enter Voltera
              Sciences.
            </p>

            <div className="mt-5 grid gap-2.5">
              <label className={styles.choice}>
                <input
                  ref={firstCheckboxRef}
                  type="checkbox"
                  checked={ageConfirmed}
                  onChange={(event) => setAgeConfirmed(event.target.checked)}
                />
                <span>
                  I am <strong>21 years of age or older.</strong>
                </span>
              </label>
              <label className={styles.choice}>
                <input
                  type="checkbox"
                  checked={researchConfirmed}
                  onChange={(event) =>
                    setResearchConfirmed(event.target.checked)
                  }
                />
                <span>
                  I am a <strong>qualified researcher</strong> purchasing
                  exclusively for in-vitro or laboratory research. These
                  products are not for human consumption, clinical, or
                  veterinary use.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={confirmedCount !== 2}
              className={styles.enter}
            >
              Enter Voltera Sciences
              <ArrowRight aria-hidden="true" size={18} />
            </button>

            <p className="mt-4 text-ng-data leading-relaxed text-slate-300">
              By continuing, you confirm that both statements are accurate.
              These products are not approved for diagnostic or therapeutic
              applications.
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/12 pt-3 text-ng-data">
              <span className="text-slate-300">
                Under 21 or not a researcher?
              </span>
              <a
                href="https://www.google.com/"
                className="font-semibold text-[#f1ca7d] underline underline-offset-4"
              >
                Leave site
              </a>
            </div>
          </form>
        </div>
      </div>
    </dialog>
  );
}
