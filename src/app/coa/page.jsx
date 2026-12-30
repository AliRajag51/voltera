import { pageSeo } from "@/lib/wp/seo";
import CoALibrary from "@/components/coa/CoALibrary";

export const generateMetadata = pageSeo("coa-library", "/coa", {
  title: "Certificates of Analysis | Voltera Sciences",
  description:
    "Explore batch-specific Certificates of Analysis, laboratory testing documentation, and analytical results for Voltera Sciences research compounds.",
});
export default async function CoAPage({ searchParams }) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  return <CoALibrary key={query} initialQuery={query} />;
}
