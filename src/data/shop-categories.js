import { FlaskRound, LayoutGrid, Snowflake, SprayCan } from "lucide-react";

import { PRODUCT_FORMS } from "@/data/products";

const icons = {
  lyophilized: Snowflake,
  "complex-elixirs": FlaskRound,
  sprays: SprayCan,
};

const descriptions = {
  lyophilized: "Freeze-dried compounds supplied as powder.",
  "complex-elixirs": "Multi-compound blends and liquid formulations.",
  sprays: "Research compounds supplied in spray format.",
};

// The four shop categories the client uses, in the client's order.
// Shared by the header Shop menu and the home page category cards.
export const SHOP_CATEGORIES = [
  {
    slug: "all",
    label: "All",
    icon: LayoutGrid,
    href: "/shop",
    description: "Browse the full research catalog.",
  },
  ...PRODUCT_FORMS.map(({ slug, label }) => ({
    slug,
    label,
    icon: icons[slug],
    href: `/shop?category=${slug}`,
    description: descriptions[slug],
  })),
];
