import HomeSections from "@/components/HomeSections";
import ChristmasHero from "./ChristmasHero";
import GiftDays from "./GiftDays";
import GiftOffer from "./GiftOffer";

/** The home page during the Countdown to Christmas: the snow hero and the nine
    days, then the home page's own sections. */
export default function ChristmasHome({ now, drops, previewDay = null }) {
  return (
    <main className="section-flow christmas-page">
      <ChristmasHero />
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <GiftOffer serverNow={now} previewDay={previewDay} className="my-6" />
      </div>
      <GiftDays serverNow={now} drops={drops} previewDay={previewDay} />
      <HomeSections />
    </main>
  );
}
