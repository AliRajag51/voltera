import HomeSections from "@/components/HomeSections";
import ChristmasHero from "./ChristmasHero";
import { draftDay } from "./draft";
import GiftDays from "./GiftDays";

/*
 * Christmas landing page: the snow hero and the nine days of mystery gifts,
 * December 17 to 25, then the home page's own sections. A draft: see draft.js.
 */

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Nine Days of Mystery Gifts",
  description:
    "Nine one-day gifts at Voltera Sciences, December 17 to 25. A new one unlocks every night at midnight Central Time.",
  alternates: { canonical: "/christmas" },
  robots: { index: false, follow: false },
};

export default async function ChristmasPage({ searchParams }) {
  const previewDay = draftDay(await searchParams);

  return (
    <main className="section-flow christmas-page">
      <ChristmasHero />
      <GiftDays serverNow={Date.now()} previewDay={previewDay} />
      <HomeSections />
    </main>
  );
}
