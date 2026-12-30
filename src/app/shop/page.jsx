import { pageSeo } from "@/lib/wp/seo";
import ShopClient from "@/components/shop/ShopClient";
import { isBogoLive } from "@/lib/wp/bogo";

export const generateMetadata = pageSeo("shop", "/shop", {
  title: "Shop Research Peptides | Voltera Sciences",
  description:
    "Explore the Voltera Sciences collection of premium research peptides and laboratory compounds, with a focus on quality, purity, and consistency.",
});

export default async function ShopPage({ searchParams }) {
  const [params, bogoLive] = await Promise.all([searchParams, isBogoLive()]);
  return (
    <ShopClient
      key={JSON.stringify([params?.category || "all", params?.search || ""])}
      initialSearch={params?.search || ""}
      initialCategory={params?.category || "all"}
      bogoLive={bogoLive}
    />
  );
}
