import BogoBanner from "@/components/sales/BogoBanner";
import ChristmasBogo from "./ChristmasBogo";
import GiftOffer from "../GiftOffer";
import TodaysGift from "./TodaysGift";

/** The top of the sales page for Christmas: Today's Daily Drop, then the BOGO. */
export default function ChristmasBanner({ now, drops, previewDay = null }) {
  return (
    <BogoBanner
      lead={
        <>
          <GiftOffer serverNow={now} previewDay={previewDay} className="mx-[3px] mt-[3px] mb-6" />
          <TodaysGift serverNow={now} drops={drops} previewDay={previewDay} />
        </>
      }
      panel={<ChristmasBogo />}
    />
  );
}
