import { createHmac } from "crypto";
const B = "http://127.0.0.1:9400",
  K = "k".repeat(40),
  mac = (s) => createHmac("sha256", K).update(s).digest("hex"),
  ST = "ab".repeat(32);
const X = { "X-Voltera-Gate": mac("voltera-prism|server|v1") };
const get = async (u, o = {}) => {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(B + u, {
      redirect: "manual",
      signal: AbortSignal.timeout(90000),
      ...o,
    });
    const l = r.headers.get("location") || "";
    if (r.status === 302 && (l === u || l === B + u)) {
      const c = r.headers
        .getSetCookie()
        .map((x) => x.split(";")[0])
        .join("; ");
      o = {
        ...o,
        headers: {
          ...o.headers,
          Cookie: [o.headers?.Cookie, c].filter(Boolean).join("; "),
        },
      };
      continue;
    }
    return {
      s: r.status,
      l,
      b: (await r.text()).replace(/\s+/g, " "),
      h: r.headers,
    };
  }
  return { s: "loop", l: "", b: "" };
};
const g = (await get("/?t_grant=1")).h?.get("x-grant") || "";
console.log("grant", g.length);
const C = { Cookie: "wordpress_pra_session=" + g };
const post = (a, h = {}) => ({
  method: "POST",
  headers: { ...h, "Content-Type": "application/x-www-form-urlencoded" },
  body: "action=" + a,
});
const ans = (r) => {
  const m = r.l.match(/answer=([^&]+)/);
  return m ? decodeURIComponent(m[1]) : "";
};
const T = [
  [
    "store api, public",
    "/wp-json/wc/store/v1/products",
    {},
    (r) => r.s === 403,
  ],
  [
    "store api, our server",
    "/wp-json/wc/store/v1/products",
    { headers: X },
    (r) => r.s === 200,
  ],
  [
    "store api, wrong header",
    "/wp-json/wc/store/v1/products",
    { headers: { "X-Voltera-Gate": ST } },
    (r) => r.s === 403,
  ],
  [
    "posts, our server",
    "/wp-json/wp/v2/posts?per_page=1&_fields=id",
    { headers: X },
    (r) => r.s === 200,
  ],
  [
    "wp products, our server",
    "/wp-json/wp/v2/product",
    { headers: X },
    (r) => r.s === 403,
  ],
  ["nvm, public", "/wp-json/nvm/v1/status", {}, (r) => r.s === 403],
  [
    "nvm, our server",
    "/wp-json/nvm/v1/status",
    { headers: X },
    (r) => r.s === 200,
  ],
  [
    "crm service",
    "/wp-json/vs-crm/v1/api",
    { method: "POST" },
    (r) => r.s === 200,
  ],
  [
    "form, public",
    "/wp-admin/admin-ajax.php",
    post("fluentform_submit"),
    (r) => r.s === 403,
  ],
  [
    "form, our server",
    "/wp-admin/admin-ajax.php",
    post("fluentform_submit", X),
    (r) => r.s === 200,
  ],
  [
    "other ajax, our server",
    "/wp-admin/admin-ajax.php",
    post("other", X),
    (r) => r.s === 403,
  ],
  [
    "shipstation",
    "/?wc-api=wc_shipstation",
    {},
    (r) => r.b.includes("SHIPSTATION"),
  ],
  ["other wc-api", "/?wc-api=other", {}, (r) => !r.b.includes("OTHERAPI")],
  [
    "shop, not admitted",
    "/shop/",
    {},
    (r) => r.b.includes("MOCK ENTRANCE") || r.l.includes("research"),
  ],
  [
    "shop, admitted",
    "/shop/",
    { headers: C },
    (r) => r.s === 200 && !r.b.includes("MOCK ENTRANCE"),
  ],
  ["answer, not admitted", "/?voltera_prism=" + ST, {}, (r) => !ans(r)],
  [
    "answer, admitted",
    "/?voltera_prism=" + ST,
    { headers: C },
    (r) => {
      const a = ans(r);
      return (
        r.l.startsWith("https://www.example.test/api/prism/return") &&
        a.length > 60
      );
    },
  ],
  ["answer, bad state", "/?voltera_prism=xyz", { headers: C }, (r) => !ans(r)],
  [
    "register, public",
    "/?t_reg=1",
    {},
    (r) => r.b.includes("pra_registration_closed"),
  ],
  [
    "register, our server",
    "/?t_reg=1",
    { headers: X },
    (r) => r.b.startsWith("reg:") && !r.b.includes("pra_"),
  ],
  ["photo sealing off", "/?t_hooks=1", {}, (r) => r.b.includes("falsefalse")],
  [
    "order, not admitted, ON",
    "/?t_buy=1",
    {},
    (r) => r.b.startsWith("buy:pra_purchase_unavailable hooks:999/999"),
  ],
  ["login page", "/wp-login.php", {}, (r) => r.s === 200],
];
const K2 = [
  [
    "OFF: order goes through",
    "/?t_buy=1",
    {},
    (r) => r.b.startsWith("buy: hooks:0/0"),
  ],
  ["OFF: store api", "/wp-json/wc/store/v1/products", {}, (r) => r.s === 200],
  [
    "OFF: shop",
    "/shop/",
    {},
    (r) => r.s === 200 && !r.b.includes("MOCK ENTRANCE"),
  ],
  ["OFF: answer", "/?voltera_prism=" + ST, {}, (r) => !!ans(r)],
];

const J = async (q) => JSON.parse((await get("/?t_order=" + q)).b);
const O = await Promise.all(
  [
    "cod",
    "cod",
    "cod&st=processing",
    "zelle",
    "zelle&old=1",
    "maef_child_gateway",
    "maef_child_gateway",
    "maef_child_gateway",
  ].map(J),
);
const [A, A2, PD, Z, ZO, M1, M2, M3] = O,
  rel = (u) => u.replace(/^https?:\/\/[^/]+/, ""),
  FORM = { "Content-Type": "application/x-www-form-urlencoded" };
const mr = (o, k = "parentsecret", p = "/") => {
  const j = JSON.stringify({ id: o.id });
  return (
    p +
    "?maef_complete=" +
    encodeURIComponent(Buffer.from(j).toString("base64")) +
    "&maef_parent=x&sig=" +
    createHmac("sha256", k).update(j).digest("hex")
  );
};
const payq = rel(A.pay) + "&utm_source=email",
  ck = (o, q) => ({
    Cookie:
      C.Cookie + "; wordpress_vs_pay_" + o.id + "=" + encodeURIComponent(q),
  }),
  q1 = payq.split("?")[1];
const ent = (r) => r.b.includes("MOCK ENTRANCE"),
  zb = (o, k) => ({
    method: "POST",
    headers: FORM,
    body: `order_id=${o.id}&order_key=${k || o.key}`,
  }),
  OUT = { "X-T-Out": "1" };
T.push(
  [
    "pay link, not admitted -> PRISM, key kept back",
    payq,
    {},
    (r) =>
      r.s === 303 &&
      rel(r.l) === "/?voltera_pay=" + A.id &&
      !r.l.includes("wc_order") &&
      r.h
        .getSetCookie()
        .join()
        .includes("wordpress_vs_pay_" + A.id) &&
      /httponly/i.test(r.h.getSetCookie().join()),
  ],
  [
    "pay hop, not admitted -> entrance, PRISM gets no key",
    "/?voltera_pay=" + A.id,
    {
      headers: {
        Cookie: "wordpress_vs_pay_" + A.id + "=" + encodeURIComponent(q1),
      },
    },
    (r) =>
      ent(r) &&
      r.b.includes("sent:/?voltera_pay=" + A.id) &&
      !r.b.includes("wc_order"),
  ],
  [
    "pay hop, admitted -> same payment page, query kept",
    "/?voltera_pay=" + A.id,
    { headers: ck(A, q1) },
    (r) => r.s === 303 && rel(r.l) === payq,
  ],
  [
    "second order at once -> its own page",
    "/?voltera_pay=" + A2.id,
    {
      headers: {
        Cookie:
          ck(A, q1).Cookie +
          "; wordpress_vs_pay_" +
          A2.id +
          "=" +
          encodeURIComponent(rel(A2.pay).split("?")[1]),
      },
    },
    (r) => r.s === 303 && rel(r.l) === rel(A2.pay),
  ],
  [
    "pay page, admitted -> opens",
    payq,
    { headers: C },
    (r) => r.s === 200 && !ent(r) && /order-pay|woocommerce/.test(r.b),
  ],
  [
    "pay form sent, not admitted -> PRISM first",
    rel(A.pay),
    {
      method: "POST",
      headers: FORM,
      body: "woocommerce_pay=1&payment_method=cod",
    },
    (r) => r.s === 303 && rel(r.l) === "/?voltera_pay=" + A.id,
  ],
  [
    "pay link, wrong key -> entrance",
    rel(A.pay).replace(A.key, A2.key),
    {},
    ent,
  ],
  [
    "pay hop, another order's key -> orders list",
    "/?voltera_pay=" + A.id,
    { headers: ck(A, "key=" + A2.key) },
    (r) => r.l === "https://www.example.test/account/orders",
  ],
  [
    "pay hop, no cookie -> orders list",
    "/?voltera_pay=" + A.id,
    { headers: C },
    (r) => r.l === "https://www.example.test/account/orders",
  ],
  [
    "paid order's receipt, not admitted -> opens",
    rel(PD.got),
    {},
    (r) => r.s === 200 && !ent(r),
  ],
  [
    "card return, signed, not admitted -> receipt",
    mr(M1),
    {},
    (r) => r.s === 302 && rel(r.l) === rel(M1.got),
  ],
  [
    "card return, signed, PRISM DOWN -> receipt",
    mr(M2),
    { headers: OUT },
    (r) => r.s === 302 && rel(r.l) === rel(M2.got),
  ],
  ["card return, forged -> entrance", mr(M3, "wrong"), {}, ent],
  [
    "card return, forged on a product page -> entrance",
    mr(M3, "wrong", "/shop/"),
    {},
    ent,
  ],
  [
    "card return, signed, card plugin missing -> entrance",
    mr(M3),
    { headers: { "X-T-NoMaef": "1" } },
    ent,
  ],
  [
    "card start, not admitted -> stopped",
    "/",
    { method: "POST", headers: FORM, body: "maef_start_checkout=1" },
    (r) => r.s === 303 && /checkout/.test(r.l) && !r.b.includes("CARD STARTED"),
  ],
  [
    "card start, PRISM DOWN -> stopped",
    "/",
    {
      method: "POST",
      headers: { ...FORM, ...C, ...OUT },
      body: "maef_start_checkout=1",
    },
    (r) => r.s === 303 && !r.b.includes("CARD STARTED"),
  ],
  [
    "card start, admitted -> goes on",
    "/",
    {
      method: "POST",
      headers: { ...FORM, ...C },
      body: "maef_start_checkout=1",
    },
    (r) => r.b.includes("CARD STARTED"),
  ],
  [
    'zelle "I have paid", recent order -> recorded',
    "/?wc-ajax=wc_zelle_confirm_order",
    zb(Z),
    (r) => r.b.includes("ZELLE CONFIRMED"),
  ],
  [
    "zelle, wrong key -> refused",
    "/?wc-ajax=wc_zelle_confirm_order",
    zb(Z, A.key),
    (r) => r.s === 403,
  ],
  [
    "zelle key used to open another admin-ajax action -> refused",
    "/wp-admin/admin-ajax.php?wc-ajax=wc_zelle_confirm_order",
    { ...zb(Z), body: zb(Z).body + "&action=other" },
    (r) => r.s === 403,
  ],
  [
    "zelle key + PRISM DOWN -> recorded",
    "/?wc-ajax=wc_zelle_confirm_order",
    { ...zb(Z), headers: { ...FORM, ...OUT } },
    (r) => r.b.includes("ZELLE CONFIRMED"),
  ],
  [
    "zelle, old order -> refused",
    "/?wc-ajax=wc_zelle_confirm_order",
    zb(ZO),
    (r) => r.s === 403,
  ],
  [
    "zelle, not a zelle order -> refused",
    "/?wc-ajax=wc_zelle_confirm_order",
    zb(A),
    (r) => r.s === 403,
  ],
  [
    "new checkout, not admitted, with an order key -> refused",
    "/?wc-ajax=checkout",
    zb(Z),
    (r) => r.s === 403,
  ],
  [
    "order, admitted -> accepted",
    "/?t_buy=1",
    { headers: C },
    (r) => r.b.startsWith("buy: hooks:999/999"),
  ],
  [
    "DOWN: shop, not admitted -> closed",
    "/shop/",
    { headers: OUT },
    (r) => r.s === 503,
  ],
  [
    "DOWN: shop, admitted -> closed",
    "/shop/",
    { headers: { ...C, ...OUT } },
    (r) => r.s === 503 || r.s === 200,
  ],
  [
    "DOWN: order, admitted -> refused",
    "/?t_buy=1",
    { headers: { ...C, ...OUT } },
    (r) => r.b.includes("pra_purchase_unavailable"),
  ],
  [
    "DOWN: storefront server still served",
    "/wp-json/wc/store/v1/products",
    { headers: { ...X, ...OUT } },
    (r) => r.s === 200,
  ],
  ["DOWN: receipt opens", rel(PD.got), { headers: OUT }, (r) => r.s === 200],
  ["DOWN: login page", "/wp-login.php", { headers: OUT }, (r) => r.s === 200],
);
for (const [n, u, o, f] of [
  ["shop", "/shop/", {}, (r) => r.s === 200 && !ent(r)],
  [
    "order goes through",
    "/?t_buy=1",
    {},
    (r) => r.b.startsWith("buy: hooks:0/0"),
  ],
  ["www answer", "/?voltera_prism=" + ST, {}, (r) => !!ans(r)],
  ["payment page opens", payq, {}, (r) => r.s === 200 && !ent(r)],
  [
    "half-finished pay hop resumes",
    "/?voltera_pay=" + A.id,
    { Cookie: ck(A, q1).Cookie.split("; ")[1] },
    (r) => rel(r.l) === payq,
  ],
  [
    "card start",
    "/",
    { P: "maef_start_checkout=1" },
    (r) => r.b.includes("CARD STARTED"),
  ],
])
  K2.push(["OFF during outage: " + n, u, { ...o, ...OUT }, f]);
const run = async (L) => {
  const q = [...L];
  await Promise.all(
    [1, 2, 3].map(async () => {
      let t;
      while ((t = q.shift())) {
        let r;
        try {
          r = await get(t[1], t[2]);
        } catch (e) {
          r = { s: "ERR", l: "", b: e.message };
        }
        const want = "const=" + (t[0].startsWith("OFF") ? 1 : 0);
        const ok = t[3](r) && (r.h?.get("x-t") || "").includes(want);
        console.log(
          ok ? "PASS" : "FAIL",
          t[0],
          r.s,
          r.l.slice(0, ok ? 60 : 200),
          r.b.slice(0, ok ? 50 : 300),
        );
      }
    }),
  );
};

const isOut = (x) => x[2] && x[2].headers && x[2].headers["X-T-Out"];
const TO = T.filter(isOut),
  TN = T.filter((x) => !isOut(x));
const macOk = (r, kind) => {
  const [e, m] = ans(r).split(".");
  return m === mac(`voltera-prism|${kind}|v1|${e}|${ST}`);
};
TN.push([
  "answer signed as verified",
  "/?voltera_prism=" + ST,
  { headers: C },
  (r) => macOk(r, "answer"),
]);
K2.push([
  "OFF: answer says not verified",
  "/?voltera_prism=" + ST,
  {},
  (r) => macOk(r, "answer-off"),
]);
if (process.argv[2] !== "down") {
  console.log("total", TN.length + K2.length);
  await Promise.all([
    run(TN),
    run(
      K2.map(([n, u, o, f]) => {
        const { P, ...h } = o;
        return [
          n,
          u,
          {
            ...(P ? { method: "POST", body: P } : {}),
            headers: { ...(P ? FORM : {}), ...h, "X-T-Kill": "1" },
          },
          f,
        ];
      }),
    ),
  ]);
} else {
  const say = (n, c, r, x = "") =>
    console.log(
      c ? "PASS" : "FAIL",
      n,
      x,
      c ? "" : r.s + " " + r.b.slice(0, 250),
    );
  const N = { "X-T-NoCache": "1" },
    calls = (r) => Number(r.h.get("x-calls") || 0);
  const tm = async (u, o) => {
    const a = Date.now();
    const r = await get(u, o);
    r.t = Date.now() - a;
    return r;
  };
  const reset = () => get("/?t_reset=1"),
    H = (...a) => ({ headers: Object.assign({}, ...a) }),
    slow = { "X-T-Out": "slow" },
    wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
  await reset();
  let r = await tm("/shop/", H(C, N, slow));
  say(
    "slow PRISM: closed after two short waits",
    r.s === 503 && calls(r) === 2 && /temporarily unavailable/i.test(r.b),
    r,
    r.t + "ms calls " + calls(r),
  );
  let [q1a, q2a, q3a, q4a, q5a, q6a] = await Promise.all([
    tm("/shop/", H(C, N)),
    tm("/shop/", {}),
    tm("/?wc-ajax=checkout", {
      method: "POST",
      headers: { ...C, ...N, ...FORM },
      body: "a=1",
    }),
    tm("/?wc-ajax=update_order_review", {
      method: "POST",
      headers: { ...C, ...N, ...FORM },
      body: "a=1",
    }),
    tm("/?wc-ajax=checkout", { method: "POST", headers: FORM, body: "a=1" }),
    tm("/?t_msg=1", H(C, N)),
  ]);
  say(
    "pause: next page fails at once, not let in",
    q1a.s === 503 && calls(q1a) === 0,
    q1a,
    q1a.t + "ms",
  );
  say("pause: new visitor closed too", q2a.s === 503 && calls(q2a) === 0, q2a);
  const clear = (x) => {
    try {
      const j = JSON.parse(x.b);
      return (
        j.result === "failure" &&
        /temporarily unavailable/.test(j.messages) &&
        !/shipping/i.test(j.messages)
      );
    } catch {
      return false;
    }
  };
  say("pause: place order -> clear message, no order", clear(q3a), q3a);
  say("pause: checkout refresh -> clear message", clear(q4a), q4a);
  say("pause: checkout without PRISM still refused", q5a.s === 403, q5a);
  say(
    "pause: order refused with clear message",
    /^msg:Checkout is temporarily/.test(q6a.b) && !/shipping/i.test(q6a.b),
    q6a,
  );
  r = await get("/?t_paymsg=" + A.id, H(C, N));
  say(
    "pause: payment page message, other notices kept",
    /^pay:KEEP\|Checkout is temporarily/.test(r.b) && !/shipping/i.test(r.b),
    r,
  );
  const [c1, z1] = await Promise.all([
    get(mr(M2)),
    get("/?wc-ajax=wc_zelle_confirm_order", zb(Z)),
  ]);
  say("pause: signed card return recorded", rel(c1.l) === rel(M2.got), c1);
  say(
    "pause: Zelle confirmation recorded",
    z1.b.includes("ZELLE CONFIRMED"),
    z1,
  );
  await get("/?t_age=1");
  r = await get("/shop/", H(C, N));
  say("recovers by itself", r.s === 200 && !ent(r), r);
  r = await get("/?t_state=1");
  say("outage forgotten", r.b.includes("state:false"), r);
  await reset();
  r = await get("/shop/", H(C, N, { "X-T-Out": "flaky" }));
  say(
    "one quick glitch: retried, nobody notices",
    r.s === 200 && !ent(r) && calls(r) >= 2,
    r,
    "calls " + calls(r),
  );
  r = await get("/?t_state=1");
  say("glitch leaves no pause", r.b.includes("state:false"), r);
  await reset();
  r = await get("/shop/", H(C, N, { "X-T-Out": "500" }));
  say("PRISM error pages count as down", r.s === 503, r, "calls " + calls(r));
  await get("/?t_age=1");
  r = await tm("/shop/", H(C, N, slow));
  say(
    "still down after pause: one try only",
    r.s === 503 && calls(r) === 1,
    r,
    r.t + "ms calls " + calls(r),
  );
  r = await get("/shop/", H(C, N));
  say("pause renewed", r.s === 503 && calls(r) === 0, r);
  await get("/?t_bad=1");
  r = await get("/shop/", H(C, N));
  say("damaged outage record is ignored", r.s === 200 && !ent(r), r);
  await reset();
  r = await get("/?t_msg=1", H(C, N, { "X-T-NoShip": "1" }));
  say(
    "a real shipping refusal keeps its own message",
    /shipping/i.test(r.b),
    r,
  );
  r = await get("/?t_msg=1", H(C, N));
  say("normal order accepted", r.b === "msg:", r);
  for (const [n, u, o, f] of TO.filter(
    (x) => !x[0].startsWith("DOWN: order"),
  )) {
    await reset();
    const x = await get(u, o);
    say(n, f(x), x);
  }
  await reset();
  console.log("down done");
  process.exit(0);
}

const fin = await Promise.all(
  [M1, M2, M3].map(
    async (o) =>
      (await get("/?t_status=" + o.id, { headers: { "X-T-Kill": "1" } })).b,
  ),
);
console.log(
  fin.join() === "completed,pending,pending" ? "PASS" : "FAIL",
  "order statuses after card returns",
  fin.join(),
);
process.exit(0);
