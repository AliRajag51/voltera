import "server-only";
import { unstable_cache } from "next/cache";
import { adminAccess } from "./admin";
import { allowed, ladderTestOn } from "./gift-ladder-test";
import { bridgeApi } from "./store-api";

/*
 * December 25: 10% off everything and the gift ladder, beside that day's Daily
 * Drop (client, 2026-12-25). WordPress
 * (voltera-commerce/modules/gift-ladder.php) says who has the offer, everyone or
 * administrators only, and does all of the pricing.
 */

const CHECK_EVERY_SECONDS = 60;
const PATIENCE_MS = 2500;

const cachedAnswer = unstable_cache(
  async () => {
    try {
      return (await bridgeApi("/gift-ladder"))?.audience || "";
    } catch (error) {
      // WordPress does not have the offer. Anything else is asked again.
      if (error?.status === 404) return "";
      throw error;
    }
  },
  ["gift-day-v2"],
  { revalidate: CHECK_EVERY_SECONDS },
);

async function hasOffer() {
  const audience = await cachedAnswer();
  if (audience === "admins") return (await adminAccess()) === "admin";
  return audience === "all";
}

/** Whether this visitor has the offer at this moment. Any doubt means no. */
export async function isGiftDay() {
  if (ladderTestOn) return allowed(); // on this computer only
  let timer;
  const tooSlow = new Promise((resolve) => {
    timer = setTimeout(() => resolve(false), PATIENCE_MS);
  });
  const answer = await Promise.race([
    hasOffer().catch((error) => {
      console.error("The gift offer could not be read:", error?.message);
      return false;
    }),
    tooSlow,
  ]);
  clearTimeout(timer);
  return answer;
}
