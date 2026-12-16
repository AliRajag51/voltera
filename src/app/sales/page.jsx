import ChristmasBanner from "@/app/christmas/sales/ChristmasBanner";
import ShopClient from "@/components/shop/ShopClient";
import { getBogoOffer } from "@/lib/wp/bogo";
import { getCatalog } from "@/lib/wp/catalog";
import { getCampaign } from "@/lib/wp/daily-drops";

export const metadata = {
  title: "Sales & Special Offers | Voltera Sciences",
  description:
    "Explore current promotions and special offers on research compounds at Voltera Sciences.",
};

export default async function SalesPage({ searchParams }) {
  const [params, bogoOffer, campaign] = await Promise.all([
    searchParams,
    getBogoOffer(),
    getCampaign(await getCatalog().catch(() => [])),
  ]);

  const page = (
    <ShopClient
      key={JSON.stringify([
        "sales",
        params?.category || "all",
        params?.search || "",
      ])}
      initialSearch={params?.search || ""}
      initialCategory={params?.category || "all"}
      mode="sale"
      bogoLive={Boolean(bogoOffer)}
      bogoOffer={bogoOffer}
      {...(campaign.on && {
        banner: <ChristmasBanner now={campaign.now} drops={campaign.drops} />,
      })}
    />
  );

  return campaign.on ? <div className="christmas-page">{page}</div> : page;
}
