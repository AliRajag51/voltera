"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Gift as GiftIcon } from "lucide-react";
import { Box, Countdown, Deal, Terms, useDeal } from "@/app/home-preview/Christmas";
import { DAYS, GIFTS, opensAt } from "@/app/home-preview/gifts";
import { DRAFT_QUERY } from "../draft";
import { useGiftClock } from "../useGiftClock";
import styles from "./todays-gift.module.css";

/*
 * The special of the day, above the BOGO on the sales page. Already open here:
 * people on this page came to see the offers. It changes itself at midnight,
 * counts down to the first gift before the campaign, and is gone after it.
 */
export default function TodaysGift({ serverNow, previewDay = null }) {
  const { now, day } = useGiftClock(serverNow, previewDay);
  const live = day >= 1 && day <= DAYS;
  const gift = live ? GIFTS[day - 1] : null;
  const deal = useDeal(gift);

  if (day > DAYS) return null;

  const allGifts = (
    <Link href={`/christmas${DRAFT_QUERY}#nine-gifts`} className={styles.all}>
      See all nine days
    </Link>
  );

  return (
    <section aria-labelledby="todays-gift-heading" className={styles.card}>
      <div className={styles.view}>
        <Image src="/assets-v/snow-scene.webp" alt="" width={2880} height={700} sizes="1100px" className={styles.snow} />
        <span className={styles.box}>
          {/* Until the first gift opens, the box says nothing about it. */}
          <Box key={day} gift={gift} wrap={gift?.wrap ?? "red"} open={live} sizes="320px" vialSizes="130px" />
        </span>
        <Image src="/assets-v/snow-bank.webp" alt="" width={1400} height={220} sizes="560px" className={styles.bank} />
      </div>

      <div className={styles.copy}>
        <p className={styles.label}>
          <GiftIcon size={17} strokeWidth={2.2} aria-hidden="true" />
          {live
            ? `Today's gift, ${day === DAYS ? "Christmas Day" : `December ${gift.date}`}`
            : "Nine days of mystery gifts"}
        </p>
        <h2 id="todays-gift-heading">{live ? gift.name : "The first gift is almost here"}</h2>
        {live ? (
          <>
            <Deal deal={deal} />
            {gift.note && <p className={styles.note}>{gift.note}</p>}
            <Terms gift={gift} />
          </>
        ) : (
          <p className={styles.note}>
            A new one unlocks here every night at midnight Central Time and lasts 24 hours.
          </p>
        )}
      </div>

      <div className={styles.act}>
        <Countdown now={now} to={opensAt(day + 1)} label={live ? "Ends in" : "Unlocks in"} />
        {live && (
          <Link href={deal.href} className={`${styles.button} snow-cap`}>
            {gift.slug ? "Shop this gift" : "Shop now"}
            <ArrowUpRight size={19} strokeWidth={2.2} aria-hidden="true" />
          </Link>
        )}
        {allGifts}
      </div>
    </section>
  );
}
