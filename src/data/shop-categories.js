import {
  FlaskRound,
  LayoutGrid,
  Snowflake,
  SprayCan,
  PackagePlus,
  Droplet,
} from "lucide-react";

import { PRODUCT_FORMS } from "@/data/products";

const icons = {
  lyophilized: Snowflake,
  "complex-elixirs": FlaskRound,
  sprays: SprayCan,
  supplies: Droplet,
};

const descriptions = {
  lyophilized: "Freeze-dried compounds supplied as powder.",
  "complex-elixirs": "Multi-compound blends and liquid formulations.",
  sprays: "Research compounds supplied in spray format.",
  supplies: "Bacteriostatic water for reconstitution.",
};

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

  {
    slug: "build-your-own-kit",
    label: "Build Your Own Kit",
    icon: PackagePlus,
    href: "/build-your-own-kit",
    description: "Customize your research kit and unlock exclusive savings.",
  },
];
