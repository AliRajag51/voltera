import BogoBanner from "@/components/sales/BogoBanner";
import ChristmasBogo from "./ChristmasBogo";
import TodaysGift from "./TodaysGift";

/** The top of the sales page for Christmas: Today's Daily Drop, then the BOGO. */
export default function ChristmasBanner({ now, drops, previewDay = null }) {
  return (
    <BogoBanner
      lead={<TodaysGift serverNow={now} drops={drops} previewDay={previewDay} />}
      panel={<ChristmasBogo />}
    />
  );
}
