import ChristmasHome from "./ChristmasHome";
import { previewCampaign } from "./preview";

/* Preview of the Christmas home page: see ./preview.js. */

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Countdown to Christmas",
  alternates: { canonical: "/" },
  robots: { index: false, follow: false },
};

export default async function ChristmasPage({ searchParams }) {
  return <ChristmasHome {...(await previewCampaign(await searchParams))} />;
}
