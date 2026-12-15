import BogoBanner from "@/components/sales/BogoBanner";
import ShopClient from "@/components/shop/ShopClient";
import { getBogoOffer } from "@/lib/wp/bogo";
import { draftDay } from "../draft";
import ChristmasBogo from "./ChristmasBogo";
import TodaysGift from "./TodaysGift";

/*
 * The sales page for Christmas: the same page with today's gift above a
 * Christmas BOGO panel. A draft: see ../draft.js. When approved, `banner` and
 * the wrapper move to src/app/sales.
 */

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Christmas Sale & Today's Gift",
  alternates: { canonical: "/sales" },
  robots: { index: false, follow: false },
};

export default async function ChristmasSalesPage({ searchParams }) {
  const previewDay = draftDay(await searchParams);
  const bogoOffer = await getBogoOffer();

  return (
    <div className="christmas-page">
      <ShopClient
        mode="sale"
        bogoLive={Boolean(bogoOffer)}
        bogoOffer={bogoOffer}
        banner={
          <BogoBanner
            lead={<TodaysGift serverNow={Date.now()} previewDay={previewDay} />}
            panel={<ChristmasBogo />}
          />
        }
      />
    </div>
  );
}
