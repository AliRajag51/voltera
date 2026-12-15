import { notFound } from "next/navigation";
import HomeSections from "@/components/HomeSections";
import ChristmasHero from "./ChristmasHero";
import GiftDays from "./GiftDays";

/*
 * Christmas landing page: the snow hero and the nine days of mystery gifts,
 * December 17 to 25, then the home page's own sections. The gifts and dates are in src/app/home-preview/gifts.js.
 *
 * DRAFT: those gifts are samples with no discount behind them, and the browser
 * receives all nine. So on the live site the page opens only through the link
 * shared with the client, /christmas?preview=client, and is "not found" without
 * it. Once the real gifts come from the server, remove that check and `robots`.
 *
 * While a draft it opens on day 3, like the home preview. ?day=5 shows another
 * day (0 = before it starts, 10 = after it ends), ?day=live the real clock.
 */

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Nine Days of Mystery Gifts",
  description:
    "Nine one-day gifts at Voltera Sciences, December 17 to 25. A new one unlocks every night at midnight Central Time.",
  alternates: { canonical: "/christmas" },
  robots: { index: false, follow: false },
};

const isPreview = process.env.VERCEL_ENV
  ? process.env.VERCEL_ENV !== "production"
  : process.env.NODE_ENV !== "production";

export default async function ChristmasPage({ searchParams }) {
  const { day, preview } = await searchParams;
  if (!isPreview && preview !== "client") notFound();

  const previewDay =
    day === "live" ? null : /^([0-9]|10)$/.test(day ?? "") ? Number(day) : 3;

  return (
    <main className="section-flow">
      <ChristmasHero />
      <GiftDays serverNow={Date.now()} previewDay={previewDay} />
      <HomeSections />
    </main>
  );
}
