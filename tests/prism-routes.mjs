import { get as httpGet } from "node:http";
import { spawn, execSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
const env0 = Object.fromEntries(
  (() => {
    try {
      return readFileSync(".env.local", "utf8");
    } catch {
      return "";
    }
  })()
    .split(/\r?\n/)
    .filter((l) => /^\w+=/.test(l))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
    }),
);
const key = env0.NVM_BRIDGE_KEY || "k".repeat(40);
const start = (port, gate) =>
  spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-p", port],
    {
      env: {
        ...process.env,
        ...env0,
        NVM_BRIDGE_KEY: key,
        WOOCOMMERCE_URL: env0.WOOCOMMERCE_URL || "https://volterasciences.com",
        PRISM_GATE: gate,
      },
      stdio: "ignore",
    },
  );
const mac = (m) => createHmac("sha256", key).update(m).digest("hex");
const ps = [start("4311", "on"), start("4312", "off")];
const g = (port, p, h = {}) =>
  fetch(`http://localhost:${port}${p}`, {
    redirect: "manual",
    headers: h,
    signal: AbortSignal.timeout(50000),
  }).then(
    async (r) => ({
      s: r.status,
      l: r.headers.get("location") || "",
      c: r.headers.getSetCookie().join(" | "),
      b: r.status === 200 ? await r.text() : "",
    }),
    (e) => ({ s: "ERR", l: "", c: "", b: e.message }),
  );
// fetch() always says "sec-fetch-mode: cors", which is not a page load.
const pageLoad = (port, path) =>
  new Promise((resolve, reject) =>
    httpGet(
      {
        port,
        path,
        headers: { "sec-fetch-mode": "navigate", "sec-fetch-dest": "document" },
      },
      (r) => {
        r.resume();
        resolve({
          s: r.statusCode,
          l: r.headers.location || "",
          c: (r.headers["set-cookie"] || []).join(" | "),
          b: "",
        });
      },
    ).on("error", reject),
  );
const ok = (n, c, r) =>
  console.log(c ? "PASS" : "FAIL", n, c ? "" : r.s + " " + r.l.slice(0, 120));
try {
  for (let i = 0; i < 40; i++) {
    const a = await g(4311, "/api/prism/return"),
      b = await g(4312, "/api/prism/return");
    if (a.s !== "ERR" && b.s !== "ERR") break;
    await new Promise((r) => setTimeout(r, 500));
  }
  const exp = Math.floor(Date.now() / 1000) + 900,
    pass = exp + "." + mac(`voltera-prism|pass|v1|${exp}`),
    S = "wp_auth=x",
    P = "prism_pass=" + pass,
    toPrism = (r) =>
      r.s === 302 || r.s === 307 ? r.l.includes("/api/prism/start") : false,
    signin = (r) => r.l.includes("catalog=locked");
  const pages = [
      "/sales",
      "/build-your-own-kit",
      "/christmas",
      "/home-preview",
    ],
    prot = ["/shop", "/products/bpc-157", "/cart", "/checkout", "/coa"];

  const links = (b) => (b.match(/\/products\/[a-z0-9-]+/g) || []).length,
    popup = (b) => b.includes("verification-title");
  const jobs = [];
  for (const p of prot) {
    jobs.push(() =>
      g(4311, p).then((r) => ok("ON guest sign-in " + p, signin(r), r)),
    );
    jobs.push(() =>
      g(4311, p, { cookie: S }).then((r) =>
        ok("ON signed in -> PRISM " + p, toPrism(r), r),
      ),
    );
  }
  for (const p of [
    "/",
    "/?catalog=locked&return_to=%2Fshop",
    "/blog",
    "/about",
    "/faqs",
    "/partner-program",
    ...pages,
  ])
    jobs.push(() =>
      g(4311, p).then((r) => ok("ON guest -> PRISM " + p, toPrism(r), r)),
    );
  for (const p of [
    "/privacy-policy",
    "/refund-policy",
    "/shipping-policy",
    "/terms-and-conditions",
    "/disclaimer",
    "/contact",
    "/account",
    "/track-order",
  ])
    jobs.push(() =>
      g(4311, p).then((r) =>
        ok(
          "ON open, no pop-up, no products " + p + " (" + links(r.b) + ")",
          r.s === 200 && !popup(r.b) && links(r.b) === 0,
          r,
        ),
      ),
    );
  jobs.push(() =>
    g(4311, "/api/catalog").then((r) =>
      ok("ON catalogue data refused", r.s === 403, r),
    ),
  );
  jobs.push(() =>
    g(4311, "/api/catalog", { cookie: P }).then((r) =>
      ok("ON catalogue data after pass", r.s === 200 && r.b.length > 1000, r),
    ),
  );
  jobs.push(() =>
    pageLoad(4311, "/?utm_source=x&gclid=1").then((r) =>
      ok(
        "ad tags kept + source remembered",
        decodeURIComponent(r.l).includes("utm_source=x&gclid=1") &&
          r.c.length > 0,
        r,
      ),
    ),
  );
  jobs.push(() =>
    g(4311, "/", { cookie: "prism_pass=" + exp + "." + "0".repeat(64) }).then(
      (r) => ok("forged pass rejected", toPrism(r), r),
    ),
  );
  jobs.push(() =>
    g(4311, "/", { "sec-fetch-dest": "empty" }).then((r) =>
      ok("background load refused", r.s === 403, r),
    ),
  );
  jobs.push(() =>
    g(4311, "/", { cookie: P }).then((r) =>
      ok(
        "ON passed: home opens, products, no pop-up",
        r.s === 200 && links(r.b) > 0 && !popup(r.b),
        r,
      ),
    ),
  );
  jobs.push(() =>
    g(4311, "/shop", { cookie: P }).then((r) =>
      ok("ON passed guest /shop -> sign-in", signin(r), r),
    ),
  );
  jobs.push(() =>
    g(4311, "/api/prism/return?answer=bad").then((r) =>
      ok("bad return stops, no loop", r.s === 400 && !r.l, r),
    ),
  );
  jobs.push(() =>
    g(4312, "/").then((r) =>
      ok(
        "OFF home unchanged with pop-up",
        r.s === 200 && popup(r.b) && links(r.b) > 0,
        r,
      ),
    ),
  );
  jobs.push(() =>
    g(4312, "/contact").then((r) =>
      ok("OFF contact keeps pop-up", r.s === 200 && popup(r.b), r),
    ),
  );
  jobs.push(() =>
    g(4312, "/api/catalog").then((r) =>
      ok("OFF catalogue data open", r.s === 200, r),
    ),
  );
  const st = "ab".repeat(32),
    e2 = Math.floor(Date.now() / 1000) + 100;
  jobs.push(() =>
    g(
      4311,
      `/api/prism/return?answer=${e2}.${mac(`voltera-prism|answer|v1|${e2}|${st}`)}`,
      { cookie: `prism_state=${st}.${Buffer.from("/").toString("base64url")}` },
    ).then((r) =>
      ok(
        "good return -> home with pass + tracking flag",
        r.s === 302 &&
          new URL(r.l).pathname === "/" &&
          /prism_pass=/.test(r.c) &&
          /prism_confirmed=1/.test(r.c),
        r,
      ),
    ),
  );
  await g(4312, "/api/catalog"); // fill the catalogue once before the rest
  for (let i = 0; i < jobs.length; i += 4)
    await Promise.all(jobs.slice(i, i + 4).map((f) => f()));

  const s2 = "cd".repeat(32),
    e3 = Math.floor(Date.now() / 1000) + 100,
    back = await g(
      4311,
      `/api/prism/return?answer=${e3}.${mac(`voltera-prism|answer-off|v1|${e3}|${s2}`)}`,
      {
        cookie: `prism_state=${s2}.${Buffer.from("/").toString("base64url")}; prism_confirmed=1`,
      },
    );
  const op = (back.c.match(/prism_pass=([^;]+)/) || [])[1] || "";
  ok(
    "ROLLBACK step 1: www lets visitor on, clears PRISM's OK",
    back.s === 302 && !!op && /prism_confirmed=;/.test(back.c),
    back,
  );
  const hm = await g(4311, "/", { cookie: "prism_pass=" + op });
  ok(
    "ROLLBACK step 1: page carries the 21+ pop-up",
    hm.s === 200 && popup(hm.b) && links(hm.b) > 0,
    hm,
  );
  const rl = await g(4312, "/", { cookie: "prism_pass=" + op });
  ok("ROLLBACK step 2: old site, pop-up", rl.s === 200 && popup(rl.b), rl);
  const fake = await g(4311, "/", {
    cookie: "prism_pass=" + op.replace(/.$/, (c) => (c === "0" ? "1" : "0")),
  });
  ok("altered pass rejected", toPrism(fake), fake);
} finally {
  for (const p of ps) p.kill();
}
