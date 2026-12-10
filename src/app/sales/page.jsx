import ShopClient from "@/components/shop/ShopClient";
import { getBogoOffer } from "@/lib/wp/bogo";

export const metadata = {
  title: "Sales & Special Offers | Voltera Sciences",
  description:
    "Explore current promotions and special offers on research compounds at Voltera Sciences.",
};

export default async function SalesPage({ searchParams }) {
  const [params, bogoOffer] = await Promise.all([searchParams, getBogoOffer()]);

  return (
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
    />
  );
}
