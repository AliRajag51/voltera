import { NextResponse } from "next/server";
import { plainText } from "@/lib/wp/catalog";
import { sameOrigin, forbidden } from "@/lib/wp/same-origin";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";
import { serverHeader } from "@/lib/wp/server-header";

/*
 * The contact form, sent to the same Fluent Forms form as WordPress's own
 * contact page, through the same public endpoint its page uses. WordPress
 * saves the entry and emails support; nothing is stored here.
 *
 * That form has three fields: names[last_name], email and message. Ours also
 * asks for a subject, which goes on the first line of the message.
 */

const FORM_ID = "1";
const CONTACT_PAGE_ID = "465";
const TIMEOUT_MS = 30_000;
const noStore = { "Cache-Control": "private, no-store" };

const UNSURE =
  "We couldn't confirm that your message was sent. Please email support@volterasciences.com instead.";

const text = (value, max) => String(value ?? "").trim().slice(0, max);
const json = (body, status = 200) => NextResponse.json(body, { status, headers: noStore });

/** Fluent Forms answers { errors: { field: { rule: "message" } } } or { errors: "…" }. */
function firstError(errors) {
  if (typeof errors === "string") return plainText(errors);
  for (const rules of Object.values(errors || {})) {
    if (typeof rules === "string") return plainText(rules);
    const message = Object.values(rules || {})[0];
    if (typeof message === "string") return plainText(message);
  }
  return "";
}

export async function POST(request) {
  if (!sameOrigin(request)) return forbidden();
  const limit = rateLimit(`contact:${clientKey(request)}`, { max: 5, windowMs: 10 * 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  let body = {};
  try {
    body = (await request.json()) || {};
  } catch {
    /* Reported as missing fields below. */
  }

  // A hidden field only bots fill in: answer as if it worked, send nothing.
  if (text(body.company_website, 200)) return json({ ok: true });

  const name = text(body.name, 100);
  const email = text(body.email, 254);
  const subject = text(body.subject, 80).replace(/\s+/g, " ");
  const message = text(body.message, 5000);

  if (!name || !message) return json({ error: "Please fill in every required field." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: "Please enter a valid email address." }, 400);
  }

  const fields = new URLSearchParams({
    __fluent_form_embded_post_id: CONTACT_PAGE_ID,
    "names[last_name]": name,
    email,
    message: subject ? `Subject: ${subject}\n\n${message}` : message,
  });

  // Sent once and never retried: no answer does not prove it was not received.
  let res;
  try {
    const base = process.env.WOOCOMMERCE_URL.replace(/\/$/, "");
    res = await fetch(`${base}/wp-admin/admin-ajax.php`, {
      method: "POST",
      headers: { Accept: "application/json", ...serverHeader() },
      body: new URLSearchParams({
        action: "fluentform_submit",
        form_id: FORM_ID,
        data: fields.toString(),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return json({ error: UNSURE }, 503);
  }

  const data = await res.json().catch(() => null);

  if (res.ok && data?.success) {
    return json({ ok: true, message: plainText(data.data?.result?.message || "") });
  }
  if (res.status >= 400 && res.status < 500 && data?.errors) {
    return json({ error: firstError(data.errors) || "Please check the form and try again." }, 400);
  }
  return json({ error: UNSURE }, 502);
}
