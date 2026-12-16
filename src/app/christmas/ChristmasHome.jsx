import HomeSections from "@/components/HomeSections";
import ChristmasHero from "./ChristmasHero";
import GiftDays from "./GiftDays";

/** The home page during the Countdown to Christmas: the snow hero and the nine
    days, then the home page's own sections. */
export default function ChristmasHome({ now, drops, previewDay = null }) {
  return (
    <main className="section-flow christmas-page">
      <ChristmasHero />
      <GiftDays serverNow={now} drops={drops} previewDay={previewDay} />
      <HomeSections />
    </main>
  );
}
