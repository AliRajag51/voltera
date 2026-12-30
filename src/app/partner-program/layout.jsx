import { pageSeo } from "@/lib/wp/seo";

// The page itself runs in the browser, so its title and description live here.
export const generateMetadata = pageSeo("partner-program", "/partner-program");

export default function PartnerProgramLayout({ children }) {
  return children;
}
