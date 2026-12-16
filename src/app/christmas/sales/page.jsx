import ShopClient from "@/components/shop/ShopClient";
import { getBogoOffer } from "@/lib/wp/bogo";
import { previewCampaign } from "../preview";
import ChristmasBanner from "./ChristmasBanner";

/* Preview of the Christmas sales page: see ../preview.js. */

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Christmas Sale & Today's Daily Drop",
  alternates: { canonical: "/sales" },
  robots: { index: false, follow: false },
};

export default async function ChristmasSalesPage({ searchParams }) {
  const campaign = await previewCampaign(await searchParams);
  const bogoOffer = await getBogoOffer();

  return (
    <div className="christmas-page">
      <ShopClient
        mode="sale"
        bogoLive={Boolean(bogoOffer)}
        bogoOffer={bogoOffer}
        banner={<ChristmasBanner {...campaign} />}
      />
    </div>
  );
}
