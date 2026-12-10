import { NextResponse } from "next/server";
import { bridgeApi } from "@/lib/wp/store-api";
import { sameOrigin, forbidden } from "@/lib/wp/same-origin";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/*
 * The homepage email form. WordPress adds the address to Retainful's Default
 * List as a subscriber; the Retainful key never leaves WordPress.
 */
const json = (body, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

export async function POST(request) {
  if (!sameOrigin(request)) return forbidden();
  const limit = rateLimit(`subscribe:${clientKey(request)}`, { max: 5, windowMs: 10 * 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  const body = await request.json().catch(() => ({}));

  // A hidden field only bots fill in: answer as if it worked, send nothing.
  if (String(body?.company_website ?? "").trim()) return json({ ok: true });

  const email = String(body?.email ?? "").trim().slice(0, 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: "Please enter a valid email address." }, 400);
  }

  try {
    const result = await bridgeApi("/retainful/subscribe", { email }, 25_000);
    if (result?.ok === true) return json({ ok: true });
  } catch (error) {
    if (error?.code === "voltera_bad_email") {
      return json({ error: "Please enter a valid email address." }, 400);
    }
  }
  return json({ error: "We couldn't sign you up just now. Please try again." }, 502);
}
