"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { trackSignUp } from "@/lib/tracking";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Wallet,
  ArrowUpRight,
  ChevronRight,
  CreditCard,
  Download,
  FileCheck2,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  MapPin,
  Package,
  Plus,
  Trash2,
  UserRound,
} from "lucide-react";
import { useProducts } from "@/context/CatalogContext";
import { queueWelcome } from "@/lib/welcome";
import { safePath } from "@/lib/wp/safe-path";
import { CheckoutLoader } from "@/components/cart/CheckoutButton";
import { GoogleButton, GoogleLink } from "@/components/account/GoogleSignIn";

const nav = [
  { slug: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { slug: "orders", label: "Orders", icon: Package },
  { slug: "downloads", label: "Downloads & COAs", icon: Download },
  { slug: "addresses", label: "Addresses", icon: MapPin },
  { slug: "details", label: "Account details", icon: UserRound },
  { slug: "password", label: "Password", icon: LockKeyhole },
  { slug: "payment-methods", label: "Payment methods", icon: CreditCard },
];
const input =
  "h-12 w-full rounded-xl border border-border bg-primary-soft/40 px-4 text-base text-charcoal outline-none transition-colors focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/10";
const money = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    Number(n) || 0,
  );
async function api(action, data) {
  const res = await fetch(`/api/account/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) {
    const error = new Error(json.error || "Request failed.");
    error.twoFactor = json.twoFactor === true;
    throw error;
  }
  return json;
}
function Field({
  label,
  name,
  type = "text",
  value,
  onChange,
  required = true,
  minLength,
  autoComplete,
}) {
  return (
    <label className="text-primary block text-ng-data font-semibold">
      {label}
      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        className={`${input} mt-2`}
      />
    </label>
  );
}
function Button({ children, busy = false }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="btn-primary h-12 px-7 text-ng-data"
    >
      <span className="relative z-10">
        {busy ? "Please wait..." : children}
      </span>

      {!busy && (
        <ArrowUpRight
          size={17}
          className="relative z-10 transition-transform duration-300 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      )}

      {busy && (
        <span className="relative z-10 h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
      )}
    </button>
  );
}
function Panel({ title, subtitle, children, action }) {
  return (
    <section className="border-border rounded-2xl border bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-primary text-xl sm:text-[25px]">
            {title}
          </h2>
          {subtitle && (
            <p className="text-muted mt-2 text-ng-body leading-6">{subtitle}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
function Empty({ icon: Icon, title, description, href, action }) {
  return (
    <div className="border-primary/20 bg-primary-soft/40 rounded-xl border border-dashed px-5 py-10 text-center">
      <Icon className="text-secondary-dark mx-auto" size={34} />
      <h3 className="font-heading text-primary mt-4 text-[22px] font-bold">
        {title}
      </h3>
      <p className="text-muted mx-auto mt-2 max-w-md text-ng-body leading-7">
        {description}
      </p>
      {href && (
        <Link href={href} className="btn-primary mt-5 h-11 px-6 text-ng-data">
          <span className="relative z-10">{action}</span>

          <ArrowUpRight
            size={16}
            className="relative z-10 transition-transform duration-300 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </Link>
      )}
    </div>
  );
}
function AuthForms({ section, onSuccess, googleLogin = false, from = null }) {
  // Each form keeps its own values: typing in one never fills the other.
  const [login, setLogin] = useState({ email: "", password: "", code: "" });
  // Shown only when WordPress says this account needs a two-factor code.
  const [useCode, setUseCode] = useState(false);
  const [register, setRegister] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    // Ticked to begin with, as on WordPress's own sign-up form.
    marketing_consent: true,
  });
  const [forgot, setForgot] = useState({ email: "" });
  const [busy, setBusy] = useState(""),
    [message, setMessage] = useState(""),
    [error, setError] = useState(""),
    // Which form the error belongs to, so it shows inside that card.
    [errorIn, setErrorIn] = useState("");
  const changer = (set) => (e) =>
    set((p) => ({ ...p, [e.target.name]: e.target.value }));
  const changeLogin = (e) => {
      // Another account: it may not need a code.
      if (e.target.name === "email" && useCode) {
        setUseCode(false);
        setLogin((p) => ({ ...p, email: e.target.value, code: "" }));
        return;
      }
      changer(setLogin)(e);
    },
    changeRegister = changer(setRegister),
    changeForgot = changer(setForgot);
  async function submit(e, action) {
    e.preventDefault();
    setBusy(action);
    setMessage("");
    setError("");
    const data = action === "login" ? login : action === "register" ? register : forgot;
    try {
      const result = await api(action, data);
      if (action === "forgot") setMessage(result.message);
      else {
        if (action === "register") {
          queueWelcome();
          // The page reloads next; let the sign-up hit leave first (max ~1.2s).
          await trackSignUp();
        }
        onSuccess();
      }
    } catch (e) {
      setErrorIn(action);
      setError(e.message);
      if (action === "login" && e.twoFactor) {
        setUseCode(true);
        setLogin((p) => ({ ...p, code: "" }));
      }
    } finally {
      setBusy("");
    }
  }
  if (section === "lost-password")
    return (
      <div className="mx-auto max-w-xl py-12">
        <Panel
          title="Forgot password?"
          subtitle="Enter the email you order with and we'll send you a link to set a new password."
        >
          <form onSubmit={(e) => submit(e, "forgot")} className="space-y-5">
            <Field
              label="Email address"
              name="email"
              type="email"
              value={forgot.email}
              onChange={changeForgot}
              autoComplete="email"
            />
            <Button busy={busy === "forgot"}>Send reset link</Button>
          </form>
          <Link
            href="/account"
            className="text-primary hover:text-secondary-dark mt-5 inline-block text-ng-data font-semibold"
          >
            Back to sign in
          </Link>
          {message && (
            <p role="status" className="text-primary mt-4 text-ng-body">
              {message}
            </p>
          )}
          {error && (
            <p role="alert" className="mt-4 text-ng-body text-red-600">
              {error}
            </p>
          )}
        </Panel>
      </div>
    );
  return (
    <div className="grid gap-6 py-10 lg:grid-cols-2 lg:gap-8 lg:py-14">
      <section className="border-border rounded-2xl border bg-white p-5 shadow-sm sm:p-9">
        <h2 className="font-heading text-primary text-[25px] sm:text-[32px]">
          Welcome back.
        </h2>
        <p className="text-muted mt-2 text-ng-body">
          Sign in with the email you order with.
        </p>
        {googleLogin && <GoogleButton from={from} />}
        <form onSubmit={(e) => submit(e, "login")} className="mt-7 space-y-5">
          <Field
            label="Email"
            name="email"
            type="email"
            value={login.email}
            onChange={changeLogin}
            autoComplete="email"
          />
          <Field
            label="Password"
            name="password"
            type="password"
            value={login.password}
            onChange={changeLogin}
            autoComplete="current-password"
          />
          {useCode && (
            <Field
              label="Two-factor code"
              name="code"
              value={login.code}
              onChange={changeLogin}
              autoComplete="one-time-code"
            />
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button busy={busy === "login"}>Sign in</Button>
            <Link
              href="/account/lost-password"
              className="text-primary hover:text-secondary-dark text-ng-data font-semibold"
            >
              Forgot password?
            </Link>
          </div>
          {error && errorIn === "login" && (
            <p
              role="alert"
              className="text-ng-body m-0 rounded-xl bg-red-50 px-4 py-3 font-medium text-red-700"
            >
              {error}
            </p>
          )}
        </form>
      </section>
      <section className="border-secondary/25 via-primary-soft rounded-2xl border bg-linear-to-br from-white to-white p-5 shadow-sm sm:p-9">
        <h2 className="font-heading text-primary text-[25px] sm:text-[32px]">
          Open an Account.
        </h2>
        <p className="text-muted mt-2 text-ng-body leading-7">
          Order history and batch certificates, filed under one address.
        </p>
        {/* WordPress's registration offer. The code is shown right after sign-up
            (WelcomePopup), so this does not promise an email. */}
        <div className="mt-5 rounded-xl border border-[#ca972b]/60 bg-[#FFF8EC] px-4 py-3.5 sm:px-5">
          <strong className="font-heading block text-[17px] leading-snug font-semibold text-[#8A6418] sm:text-[19px]">
            Get 15% off your first order
          </strong>
          <span className="text-primary mt-1 block text-ng-body">
            Register today and get your 15%-off coupon code instantly.
          </span>
        </div>
        {googleLogin && <GoogleButton from={from} offerEmails />}
        <form
          onSubmit={(e) => submit(e, "register")}
          className="mt-7 space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="First name"
              name="first_name"
              value={register.first_name}
              onChange={changeRegister}
              autoComplete="given-name"
            />
            <Field
              label="Last name"
              name="last_name"
              value={register.last_name}
              onChange={changeRegister}
              autoComplete="family-name"
            />
          </div>
          <Field
            label="Email"
            name="email"
            type="email"
            value={register.email}
            onChange={changeRegister}
            autoComplete="email"
          />
          <Field
            label="Password"
            name="password"
            type="password"
            minLength={8}
            value={register.password}
            onChange={changeRegister}
            autoComplete="new-password"
          />
          <p className="text-muted text-ng-body">At least 8 characters.</p>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#ca972b]/50 bg-[#FFF8EC] px-4 py-3.5">
            <input
              type="checkbox"
              name="marketing_consent"
              checked={register.marketing_consent}
              onChange={(e) =>
                setRegister((p) => ({ ...p, marketing_consent: e.target.checked }))
              }
              className="mt-0.5 size-5 shrink-0 accent-[#ca972b]"
            />
            <span>
              <strong className="text-ng-body block font-semibold text-[#8A6418]">
                Keep me subscribed to email updates.
              </strong>
              <span className="text-primary text-ng-data mt-0.5 block leading-relaxed">
                Receive product news, offers and marketing emails. You can
                unsubscribe at any time.
              </span>
            </span>
          </label>
          <Button busy={busy === "register"}>Open an Account</Button>
          {error && errorIn === "register" && (
            <p
              role="alert"
              className="text-ng-body m-0 rounded-xl bg-red-50 px-4 py-3 font-medium text-red-700"
            >
              {error}
            </p>
          )}
        </form>
      </section>
    </div>
  );
}
function Orders({ orders }) {
  return (
    <Panel
      title="Orders"
      subtitle="Your recent orders from Voltera Sciences."
    >
      {orders.length ? (
        <div className="divide-border divide-y">
          {orders.map((o) => (
            <div
              key={o.id}
              className="flex justify-between gap-4 py-4 text-ng-body"
            >
              <div>
                <p className="text-primary font-semibold">{o.order_number}</p>
                <p className="text-muted mt-1 capitalize">
                  {String(o.status || "").replaceAll("_", " ")}
                  {o.date
                    ? ` · ${new Date(o.date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}`
                    : ""}
                </p>
                {o.pay_url && (
                  <p className="text-muted mt-1 text-sm">
                    Not paid yet. Unpaid card orders cancel after 1 hour.
                  </p>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <strong className="text-primary">{money(o.total)}</strong>
                {o.pay_url && (
                  <a
                    href={o.pay_url}
                    className="bg-primary rounded-full px-4 py-1.5 text-sm font-semibold text-white"
                  >
                    Pay now
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Empty
          icon={Package}
          title="No orders yet"
          description="Orders you place will appear here."
          href="/shop"
          action="Browse compounds"
        />
      )}
    </Panel>
  );
}
/* Normalise "BPC-157 + TB-500 – 10MG" and "10mg" so names can be compared. */
const squash = (value = "") =>
  String(value).toLowerCase().replace(/[–—]/g, "-").replace(/\s+/g, " ").trim();

/* Find the catalogue product + strength an order line refers to. */
function certificateFor(products, itemName) {
  const name = squash(itemName);
  let best = null;
  for (const product of products) {
    const productName = squash(product.name);
    if (!name.startsWith(productName)) continue;
    const rest = name.slice(productName.length).replace(/^[\s-]+/, "");
    const variant =
      product.variants.find((v) => squash(v.label) === rest) ||
      product.variants.find((v) => rest && squash(v.label).replace(/\s/g, "") === rest.replace(/\s/g, "")) ||
      (product.variants.length === 1 ? product.variants[0] : null);
    if (!variant?.coa?.pdfUrl) continue;
    // Prefer the longest matching product name ("BPC-157 + TB-500" over "BPC-157").
    if (!best || productName.length > best.productName.length) {
      best = { productName, product, variant, record: variant.coa };
    }
  }
  return best;
}

function Downloads({ orders }) {
  const products = useProducts();
  const docs = [],
    seen = new Set();
  for (const order of orders)
    for (const item of order.items || []) {
      const match = certificateFor(products, item.name);
      if (!match) continue;
      const key = `${match.product.slug}:${match.variant.id}:${match.record.lot || ""}`;
      if (seen.has(key)) continue;
      seen.add(key);
      docs.push({
        key,
        name: `${match.product.name} ${match.variant.label}`,
        lot: match.record.lot,
        url: match.record.pdfUrl,
      });
    }
  return (
    <Panel
      title="Downloads & COAs"
      subtitle="Latest certificate of analysis for the products you have ordered."
    >
      {docs.length ? (
        <div className="space-y-4">
          {docs.map((d) => (
            <a
              key={d.key}
              target="_blank"
              rel="noopener noreferrer"
              href={d.url}
              className="border-border text-primary hover:border-secondary/50 hover:bg-primary-soft flex items-center justify-between gap-3 rounded-xl border p-4 transition-colors"
            >
              <span>
                {d.name}
                {d.lot ? ` · Batch ${d.lot}` : ""}
              </span>
              <ArrowUpRight size={18} />
            </a>
          ))}
        </div>
      ) : (
        <Empty
          icon={FileCheck2}
          title="No documents available"
          description="Certificates for the products you order will appear here."
          href="/coa"
          action="Browse CoA library"
        />
      )}
    </Panel>
  );
}
/* WooCommerce keeps exactly two addresses per customer: billing and shipping. */
const ADDRESS_TYPES = [
  { type: "shipping", label: "Shipping address" },
  { type: "billing", label: "Billing address" },
];
const blankAddress = {
  first_name: "",
  last_name: "",
  company: "",
  address_1: "",
  address_2: "",
  city: "",
  state: "",
  postcode: "",
  country: "US",
  phone: "",
  email: "",
};
function hasAddress(a) {
  return Boolean(a && (a.address_1 || a.city || a.postcode));
}
function Addresses({ addresses, reload }) {
  const [editing, setEditing] = useState(null),
    [form, setForm] = useState(blankAddress),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const change = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  const edit = (type) => {
    setForm({ ...blankAddress, ...(addresses?.[type] || {}) });
    setEditing(type);
    setError("");
  };
  const states = editing ? addresses?.[`${editing}_states`] || {} : {};
  const countries = addresses?.countries || { US: "United States (US)" };
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("address-save", { type: editing, fields: form });
      setEditing(null);
      reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (!addresses) {
    return (
      <Panel title="Addresses" subtitle="Your saved billing and shipping addresses.">
        <Empty
          icon={MapPin}
          title="Addresses are unavailable"
          description="We could not load your addresses just now. Please try again shortly."
        />
      </Panel>
    );
  }
  return (
    <Panel
      title="Addresses"
      subtitle="Used to prefill checkout. You can still change them there."
    >
      {editing ? (
        <form onSubmit={save} className="space-y-4">
          <p className="text-primary font-semibold">
            {ADDRESS_TYPES.find((t) => t.type === editing)?.label}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" name="first_name" value={form.first_name} onChange={change} autoComplete="given-name" />
            <Field label="Last name" name="last_name" value={form.last_name} onChange={change} autoComplete="family-name" />
          </div>
          <Field label="Company" name="company" required={false} value={form.company} onChange={change} autoComplete="organization" />
          <Field label="Address line 1" name="address_1" value={form.address_1} onChange={change} autoComplete="address-line1" />
          <Field label="Address line 2" name="address_2" required={false} value={form.address_2} onChange={change} autoComplete="address-line2" />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="City" name="city" value={form.city} onChange={change} autoComplete="address-level2" />
            {Object.keys(states).length ? (
              <label className="block">
                <span className="text-charcoal mb-2 block text-ng-data font-semibold">State</span>
                <select name="state" value={form.state} onChange={change} required className={input}>
                  <option value="">Select…</option>
                  {Object.entries(states).map(([code, name]) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <Field label="State" name="state" required={false} value={form.state} onChange={change} autoComplete="address-level1" />
            )}
            <Field label="ZIP" name="postcode" value={form.postcode} onChange={change} autoComplete="postal-code" />
          </div>
          <label className="block">
            <span className="text-charcoal mb-2 block text-ng-data font-semibold">Country</span>
            <select name="country" value={form.country} onChange={change} required className={input}>
              {Object.entries(countries).map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone" name="phone" type="tel" required={false} value={form.phone} onChange={change} autoComplete="tel" />
            {editing === "billing" && (
              <Field label="Email" name="email" type="email" required={false} value={form.email} onChange={change} autoComplete="email" />
            )}
          </div>
          <div className="flex gap-3">
            <Button busy={busy}>Save address</Button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="border-border text-primary hover:bg-primary-soft rounded-full border px-5 text-ng-data font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {ADDRESS_TYPES.map(({ type, label }) => {
            const a = addresses[type];
            return (
              <article key={type} className="border-border bg-surface rounded-xl border p-5">
                <strong className="text-primary">{label}</strong>
                {hasAddress(a) ? (
                  <address className="text-muted mt-3 text-ng-body leading-7 not-italic">
                    {[a.first_name, a.last_name].filter(Boolean).join(" ")}
                    {a.company && (
                      <>
                        <br />
                        {a.company}
                      </>
                    )}
                    <br />
                    {a.address_1} {a.address_2}
                    <br />
                    {a.city}
                    {a.state ? `, ${a.state}` : ""} {a.postcode}
                    <br />
                    {a.country}
                  </address>
                ) : (
                  <p className="text-muted mt-3 text-ng-body">Not set yet.</p>
                )}
                <button
                  type="button"
                  onClick={() => edit(type)}
                  className="text-primary hover:text-secondary-dark mt-4 text-ng-data font-semibold"
                >
                  {hasAddress(a) ? "Edit" : "Add address"}
                </button>
              </article>
            );
          })}
        </div>
      )}
      {error && (
        <p role="alert" className="mt-4 text-ng-body text-red-600">
          {error}
        </p>
      )}
    </Panel>
  );
}
function Details({ user, reload }) {
  const [form, setForm] = useState({ ...user }),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  const change = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("details", form);
      setNotice("Account details saved.");
      reload();
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Panel title="Account details" subtitle="Keep your information up to date.">
      <form onSubmit={save} className="max-w-2xl space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="First name"
            name="first_name"
            value={form.first_name}
            onChange={change}
          />
          <Field
            label="Last name"
            name="last_name"
            value={form.last_name}
            onChange={change}
          />
        </div>
        <Field
          label="Email"
          name="email"
          type="email"
          value={form.email}
          onChange={change}
        />
        <Field
          label="Phone"
          name="phone"
          type="tel"
          required={false}
          value={form.phone || ""}
          onChange={change}
        />
        {form.email !== user.email && (
          <Field
            label="Current password (to change your email)"
            name="current_password"
            type="password"
            value={form.current_password || ""}
            onChange={change}
            autoComplete="current-password"
          />
        )}
        <Button busy={busy}>Save changes</Button>
        {notice && (
          <p role="status" className="text-primary text-ng-body">
            {notice}
          </p>
        )}
      </form>
    </Panel>
  );
}
function Password({ reset = null, onSuccess, googleLogin = false }) {
  const resetToken = reset?.key ? reset : null;
  const [form, setForm] = useState({
      current_password: "",
      password: "",
      confirm: "",
    }),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  const change = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  async function submit(e) {
    e.preventDefault();
    if (form.password !== form.confirm) {
      setNotice("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const res = await api(
        resetToken ? "reset" : "password",
        resetToken ? { ...form, ...resetToken } : form,
      );
      setNotice(res.message);
      setForm({ current_password: "", password: "", confirm: "" });
      if (resetToken) setTimeout(onSuccess, 900);
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Panel
      title={resetToken ? "Reset password" : "Change password"}
      subtitle="Use at least eight characters."
    >
      <form onSubmit={submit} className="max-w-xl space-y-5">
        {!resetToken && (
          <Field
            label="Current password"
            name="current_password"
            type="password"
            value={form.current_password}
            onChange={change}
          />
        )}
        <Field
          label="New password"
          name="password"
          type="password"
          minLength={8}
          value={form.password}
          onChange={change}
        />
        <Field
          label="Confirm password"
          name="confirm"
          type="password"
          minLength={8}
          value={form.confirm}
          onChange={change}
        />
        <Button busy={busy}>Update password</Button>
        {googleLogin && !resetToken && (
          <p className="text-muted text-ng-body leading-7">
            Joined with Google and never set a password? Sign out, then choose
            &ldquo;Forgot password?&rdquo; on the sign-in page to create one.
          </p>
        )}
        {notice && (
          <p role="status" className="text-primary text-ng-body">
            {notice}
          </p>
        )}
      </form>
    </Panel>
  );
}
/* Only same-origin relative paths are ever followed after sign-in. */
const safeFrom = (value) => safePath(value, null);

const NOTICES = {
  signin_to_checkout: "Sign in to check out. Your cart is saved.",
  session_expired_at_checkout: "Your session expired. Sign in again to finish checking out.",
  auth_return_failed: "That sign-in link has expired. Please sign in again.",
  google_failed: "Google sign-in did not work. Please try again, or use your email and password.",
  google_use_password: "Please sign in to this account with your email and password.",
  google_email: "Your Google account has no verified email address. Please use your email and password.",
  google_denied: "This account cannot sign in here.",
  google_closed: "Account registration is not open.",
};

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** True once, on the first page after Google created an account (g_new cookie). */
function takeGoogleSignUp() {
  if (!/(?:^|; )g_new=1/.test(document.cookie)) return false;
  document.cookie = "g_new=; path=/; max-age=0";
  return true;
}

/* The Advanced Coupons balance WordPress sends with the account. Hidden until
   it does, and while it is zero. */
function StoreCredit({ amount, promo, promoExpires }) {
  const balance = Number(amount);
  if (!Number.isFinite(balance) || balance <= 0) return null;
  // Promo credit has a $100 minimum and an end date; the rest has neither.
  // Until WordPress sends the split, all of it is described as promo credit.
  const promoLeft = Math.min(Number(promo ?? balance), balance);
  const ends = promoExpires
    ? ` by ${new Date(promoExpires * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/Chicago" })}`
    : "";
  const promoRule = `on orders of $100 or more in products after coupons${ends}`;
  let note = "Applied automatically at checkout. No minimum order.";
  if (promoLeft >= balance) note = `Applied automatically at checkout ${promoRule}.`;
  else if (promoLeft > 0)
    note = `$${(balance - promoLeft).toFixed(2)} has no minimum order. $${promoLeft.toFixed(2)} is promo credit, for use ${promoRule}. Applied automatically at checkout.`;
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#E9CB8C] bg-[linear-gradient(100deg,#FFF6E0_0%,#FFFBF1_50%,#EDF5FD_100%)] p-5 sm:p-6">
      <span
        aria-hidden="true"
        className="grid size-12 shrink-0 place-items-center rounded-full bg-[image:var(--gold-metal)] text-[#3d2807]"
      >
        <Wallet size={22} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="m-0 text-sm font-semibold tracking-wider text-[#80590F] uppercase">
          Store credit
        </p>
        <p className="font-heading text-primary m-0 mt-1 text-[28px] leading-none font-semibold tabular-nums">
          ${balance.toFixed(2)}
        </p>
        <p className="text-muted m-0 mt-2 text-ng-data">
          {note}
        </p>
      </div>
      <Link
        href="/shop"
        className="bg-primary hover:bg-primary-light inline-flex h-11 items-center gap-2 rounded-full px-6 text-sm font-bold text-white transition-colors"
      >
        Shop now
        <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    </section>
  );
}

export default function AccountClient({ section = "dashboard", googleLogin = false }) {
  const router = useRouter(),
    params = useSearchParams();
  // WooCommerce reset links carry ?key=…&id=… (or &login=…).
  const reset = {
    key: params.get("key") || "",
    id: params.get("id") || "",
    login: params.get("login") || "",
  };
  const from = safeFrom(params.get("from"));
  const notice = NOTICES[params.get("error")] || "";
  const [data, setData] = useState({ user: null, orders: [], addresses: null }),
    [ready, setReady] = useState(false),
    [toCheckout, setToCheckout] = useState(false);
  const reload = useCallback(async () => {
    try {
      const res = await fetch("/api/account/me", { cache: "no-store" });
      setData(await res.json());
    } catch {
      setData({ user: null, orders: [], addresses: null });
    } finally {
      setReady(true);
    }
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  // A new account made with Google: the same steps as after the sign-up form.
  useEffect(() => {
    if (!googleLogin || !takeGoogleSignUp()) return;
    (async () => {
      // This page has only just loaded; give GA4 a moment to be there.
      for (let i = 0; i < 15 && typeof window.gtag !== "function"; i += 1) await pause(100);
      await trackSignUp({ method: "google" });
      queueWelcome();
      window.location.assign(safeFrom(from) || "/account");
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  async function logout() {
    await api("logout", {}).catch(() => {});
    // A full load clears the cart drawer and header for the next visitor.
    window.location.assign("/account");
  }
  const { user, orders, addresses } = data;
  const active = nav.find((n) => n.slug === section) || nav[0];
  return (
    <main className="bg-surface min-h-screen">
      <header className="relative isolate overflow-hidden border-b border-border page-hero-background pt-28 pb-8 sm:pt-32 lg:pt-36 lg:pb-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_50%,rgba(214,166,79,0.12),transparent_55%)]" />

          <div className="absolute inset-0 bg-linear-to-b from-white/5 via-transparent to-transparent" />

          <UserRound
            strokeWidth={0.7}
            className="absolute -right-10 -bottom-20 size-72 rotate-[-15deg] text-[var(--gold-deep)]/15 sm:right-12 sm:size-96"
          />
        </div>

        <div className="page-shell relative">
          <nav
            aria-label="Breadcrumb"
            className="mb-5 flex items-center gap-2 text-ng-data text-muted"
          >
            <Link
              href="/"
              className="transition-colors duration-300 hover:text-[var(--gold-deep)]"
            >
              Home
            </Link>

            <ChevronRight
              size={15}
              aria-hidden="true"
              className="text-[var(--gold-deep)]/80"
            />

            <span aria-current="page" className="font-semibold text-[var(--gold-deep)]">
              My Account
            </span>
          </nav>

          <h1 className="section-heading text-primary!">
            {user && section !== "dashboard" ? active.label : "My Account"}
            <span className="text-[var(--gold-deep)]">.</span>
          </h1>

          <p className="mt-5 max-w-xl font-sans text-base leading-[1.8] text-muted sm:text-[17px]">
            {user
              ? "Manage your profile, orders and documents."
              : "Sign in or create your account."}
          </p>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {!ready ? (
          <p role="status" className="text-muted py-16 text-ng-body">
            Loading account...
          </p>
        ) : section === "reset-password" && reset.key && (reset.id || reset.login) ? (
          <div className="mx-auto max-w-xl py-12">
            <Password
              reset={reset}
              onSuccess={() => router.replace("/account")}
            />
          </div>
        ) : !user ? (
          <>
            {notice && (
              <p
                role="status"
                className="border-secondary/30 text-primary mt-8 rounded-xl border bg-[#FFF8EC] px-4 py-3 text-ng-body font-medium"
              >
                {notice}
              </p>
            )}
            {googleLogin && params.get("google") === "link" && section === "dashboard" ? (
              <GoogleLink
                onSuccess={(to) => {
                  setToCheckout(/^\/(api\/)?checkout\b/.test(to || ""));
                  window.location.assign(safeFrom(to) || "/account");
                }}
              />
            ) : (
            <AuthForms
              section={section}
              googleLogin={googleLogin}
              from={from}
              onSuccess={() => {
                // A full load refreshes the header and the cart, which now
                // belongs to the account; then continue where they were going.
                // Checkout takes a few seconds to open, so say so.
                setToCheckout(/^\/(api\/)?checkout\b/.test(from || ""));
                window.location.assign(from || "/account");
              }}
            />
            )}
            {toCheckout && <CheckoutLoader />}
          </>
        ) : (
          <div className="grid items-start gap-7 py-10 lg:grid-cols-[260px_minmax(0,1fr)] lg:py-14">
            <aside className="border-border rounded-2xl border bg-white p-3 shadow-sm lg:sticky lg:top-28">
              <div className="border-border border-b p-3 pb-5">
                <p className="text-primary text-[16px] font-bold">
                  {user.first_name} {user.last_name}
                </p>
                <p className="text-muted mt-1 truncate text-ng-body">
                  {user.email}
                </p>
              </div>
              <nav
                aria-label="Account sections"
                className="mt-3 grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1"
              >
                {nav.map(({ slug, label, icon: Icon }) => (
                  <Link
                    key={slug}
                    href={
                      slug === "dashboard" ? "/account" : `/account/${slug}`
                    }
                    className={`flex items-center gap-2 rounded-xl px-3 py-3 text-ng-data font-semibold ${active.slug === slug ? "from-primary-light via-accent to-primary bg-linear-to-r text-white shadow-sm" : "hover:text-primary hover:bg-primary-soft text-charcoal"}`}
                  >
                    <Icon
                      size={18}
                      className={`shrink-0 ${active.slug === slug ? "text-accent-light" : "text-secondary-dark"}`}
                    />
                    {label}
                  </Link>
                ))}
              </nav>
              <button
                type="button"
                onClick={logout}
                className="border-border text-muted mt-3 flex w-full items-center gap-3 border-t px-3 py-4 text-ng-data font-semibold transition-colors hover:text-red-600"
              >
                <LogOut size={18} /> Sign out
              </button>
            </aside>
            <div className="min-w-0 space-y-5">
              {active.slug === "dashboard" && (
                <>
                  <div className="border-secondary/30 from-primary-light via-accent to-primary shadow-primary/10 relative isolate overflow-hidden rounded-2xl border bg-linear-to-r p-6 text-white shadow-lg sm:p-8">
                    <LayoutDashboard
                      aria-hidden="true"
                      size={160}
                      strokeWidth={0.7}
                      className="pointer-events-none absolute -right-5 -bottom-10 -z-10 text-white/10"
                    />
                    <p className="text-accent-light text-sm font-semibold tracking-wider uppercase">
                      Your Research Account
                    </p>
                    <h2 className="font-heading mt-3 text-[26px] sm:text-[34px]">
                      Welcome, {user.first_name}.
                    </h2>
                    <p className="mt-2 text-ng-body text-white/80">
                      Your research account and documentation in one place.
                    </p>
                  </div>
                  <StoreCredit
                    amount={user.store_credit}
                    promo={user.store_credit_promo}
                    promoExpires={user.store_credit_promo_expires}
                  />
                  <Orders orders={orders.slice(0, 3)} />
                  <Panel title="Quick Access">
                    <div className="grid gap-3 sm:grid-cols-2">
                      {nav.slice(1, 5).map(({ slug, label, icon: Icon }) => (
                        <Link
                          key={slug}
                          href={`/account/${slug}`}
                          className="border-border text-primary hover:border-secondary/50 hover:bg-primary-soft flex items-center gap-3 rounded-xl border p-4 text-base font-semibold transition-colors"
                        >
                          <Icon
                            size={21}
                            className="text-secondary-dark shrink-0"
                          />
                          {label}
                          <ArrowUpRight size={16} className="ml-auto" />
                        </Link>
                      ))}
                    </div>
                  </Panel>
                </>
              )}
              {active.slug === "orders" && <Orders orders={orders} />}
              {active.slug === "downloads" && <Downloads orders={orders} />}
              {active.slug === "addresses" && (
                <Addresses addresses={addresses} reload={reload} />
              )}
              {active.slug === "details" && (
                <Details key={user.id} user={user} reload={reload} />
              )}
              {active.slug === "password" && <Password googleLogin={googleLogin} />}
              {active.slug === "payment-methods" && (
                <Panel
                  title="Payment methods"
                  subtitle="Payment is taken securely at checkout."
                >
                  <Empty
                    icon={CreditCard}
                    title="No saved payment methods"
                    description="Your payment details are entered at checkout and are never stored on this site."
                  />
                </Panel>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
