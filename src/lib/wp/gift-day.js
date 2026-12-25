import "server-only";
import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { allowed, ladderTestOn } from "./gift-ladder-test";
import { readAuth } from "./session";
import { bridgeApi, bridgeReadApi } from "./store-api";

/*
 * December 25: 10% off everything and the gift ladder, beside that day's Daily
 * Drop (client, 2026-12-25). WordPress
 * (voltera-commerce/modules/gift-ladder.php) says who has the offer, everyone or
 * administrators only, and does all of the pricing.
 */

const CHECK_EVERY_SECONDS = 60;
const PATIENCE_MS = 2500;
// Someone signed in, while the offer is for administrators only: WordPress takes
// a few seconds to say who they are, so there is more time and the answer is kept.
const ADMIN_PATIENCE_MS = 12_000;
const ADMIN_KEPT_SECONDS = 300;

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

/** For showing the offer only: WordPress checks again before it prices anything. */
async function isAdmin() {
  const auth = await readAuth();
  if (!auth) return false;
  const visitor = createHash("sha256").update(auth).digest("hex");
  return unstable_cache(
    async () => {
      const answer = await bridgeReadApi("/gift-ladder", { auth });
      // Only a clear answer is kept.
      if (typeof answer?.admin !== "boolean") throw new Error("WordPress did not say.");
      return answer.admin;
    },
    ["gift-admin-v3", visitor],
    { revalidate: ADMIN_KEPT_SECONDS },
  )();
}

/** The answer, or no when it fails or takes too long. */
async function within(ms, answer) {
  let timer;
  const tooSlow = new Promise((resolve) => {
    timer = setTimeout(() => resolve(false), ms);
  });
  const result = await Promise.race([
    answer.catch((error) => {
      console.error("The gift offer could not be read:", error?.message);
      return false;
    }),
    tooSlow,
  ]);
  clearTimeout(timer);
  return result;
}

/** Whether this visitor has the offer at this moment. Any doubt means no. */
export async function isGiftDay() {
  if (ladderTestOn) return allowed(); // on this computer only
  const audience = await within(PATIENCE_MS, cachedAnswer());
  if (audience === "admins") return within(ADMIN_PATIENCE_MS, isAdmin());
  return audience === "all";
}
