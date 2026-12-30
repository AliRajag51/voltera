import { pageSeo } from "@/lib/wp/seo";

// The page itself runs in the browser, so its title and description live here.
export const generateMetadata = pageSeo("contact", "/contact");

export default function ContactLayout({ children }) {
  return children;
}
