import "server-only";
import { notFound } from "next/navigation";
import { dayAt } from "@/app/home-preview/gifts";
import { adminAccess } from "@/lib/wp/admin";
import { getCatalog } from "@/lib/wp/catalog";
import { getCampaign } from "@/lib/wp/daily-drops";

const isPreview = process.env.VERCEL_ENV
  ? process.env.VERCEL_ENV !== "production"
  : process.env.NODE_ENV !== "production";

/**
 * For the preview pages: not found without the client's link, else the campaign
 * and the day to show: ?day=0 to 10, ?day=live for the real clock, else day 1
 * until the campaign starts. The days after that are secret, so only an
 * administrator can open them early.
 */
export async function previewCampaign({ day, preview }) {
  if (!isPreview && preview !== "client") notFound();
  const all = isPreview || (await adminAccess()) === "admin";
  const { now, drops } = await getCampaign(await getCatalog(), { all, from: 1 });
  const open = Math.max(1, dayAt(now));
  if (day === "live" || (!day && dayAt(now) > 0)) return { now, drops, previewDay: null };
  const wanted = /^([0-9]|10)$/.test(day ?? "") ? Number(day) : 1;
  return { now, drops, previewDay: all ? wanted : Math.min(wanted, open) };
}
