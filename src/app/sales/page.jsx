import ShopClient from "@/components/shop/ShopClient";

export const metadata = {
  title: "Sales & Special Offers | Voltera Sciences",
  description:
    "Explore current promotions and special offers on research compounds at Voltera Sciences.",
};

export default async function SalesPage({ searchParams }) {
  const params = await searchParams;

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
    />
  );
}
