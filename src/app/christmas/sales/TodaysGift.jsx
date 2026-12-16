"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Gift as GiftIcon } from "lucide-react";
import { Box, Countdown, Deal, DropList, Terms } from "@/app/home-preview/Christmas";
import { DAYS, GIFTS, opensAt } from "@/app/home-preview/gifts";
import { useCampaignLinks } from "../draft";
import { useGiftClock } from "../useGiftClock";
import styles from "./todays-gift.module.css";

/*
 * Today's Daily Drop, above the BOGO on the sales page. Already open here:
 * people on this page came to see the offers. It changes itself at midnight,
 * counts down to the first drop before the campaign, and is gone after it.
 * Christmas Day can hold several drops at once.
 */
export default function TodaysGift({ serverNow, drops, previewDay = null }) {
  const links = useCampaignLinks();
  const { now, day } = useGiftClock(serverNow, previewDay);
  const live = day >= 1 && day <= DAYS;
  const gift = live ? GIFTS[day - 1] : null;
  const items = live ? drops[day] : null;
  const many = items?.length > 1;

  if (day > DAYS) return null;

  return (
    <section aria-labelledby="todays-drop-heading" className={styles.card}>
      <div className={styles.view}>
        <Image src="/assets-v/snow-scene.webp" alt="" width={2880} height={700} sizes="1100px" className={styles.snow} />
        <span className={styles.box}>
          {/* Until the drop opens, the box says nothing about it. */}
          <Box key={day} items={items} wrap={gift?.wrap ?? "red"} open={Boolean(items)} sizes="320px" vialSizes="130px" />
        </span>
        <Image src="/assets-v/snow-bank.webp" alt="" width={1400} height={220} sizes="560px" className={styles.bank} />
      </div>

      <div className={styles.copy}>
        <p className={styles.label}>
          <GiftIcon size={17} strokeWidth={2.2} aria-hidden="true" />
          {live ? `Today’s Daily Drop · December ${gift.date}` : "Nine days. Nine mystery offers."}
        </p>
        <h2 id="todays-drop-heading">
          {many
            ? day === DAYS
              ? "The Grand Finale"
              : "Today’s Drops"
            : items
              ? items[0].name
              : live
                ? "Today’s Drop is on its way"
                : "The first drop is almost here"}
        </h2>
        {items ? (
          <>
            {many ? <DropList items={items} /> : <Deal item={items[0]} />}
            <Terms />
            <p className={styles.research}>
              For laboratory research use only. Not for human or animal consumption.
            </p>
          </>
        ) : (
          <p className={styles.note}>
            {live
              ? "Check back soon to see what’s inside."
              : "A new one unlocks here every day at midnight Central and lasts 24 hours."}
          </p>
        )}
      </div>

      <div className={styles.act}>
        <Countdown now={now} to={opensAt(day + 1)} label={live ? "Ends in" : "Unlocks in"} />
        {items && (
          <Link href={many ? "#sale-products" : items[0].href} className={`${styles.button} snow-cap`}>
            Shop Today’s Drop
            <ArrowUpRight size={19} strokeWidth={2.2} aria-hidden="true" />
          </Link>
        )}
        <Link
          href={links.home}
          className={styles.all}
        >
          Explore the Countdown
        </Link>
      </div>
    </section>
  );
}
