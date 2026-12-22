"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

import {
  Menu,
  X,
  Search,
  UserRound,
  ShoppingBag,
  FlaskConical,
  ChevronRight,
  ChevronDown,
  ArrowRight,
} from "lucide-react";

import { useCart } from "@/context/CartContext";
import { SHOP_CATEGORIES } from "@/data/shop-categories";
import HeaderSearch from "./HeaderSearch";
import AnnouncementBar from "./AnnouncementBar";
import PaymentNotice from "./PaymentNotice";
import { useCatalog } from "@/context/CatalogContext";

const navLinks = [
  { name: "Home", href: "/" },
  { name: "Shop", href: "/shop" },
  { name: "COA", href: "/coa" },
  { name: "Contact", href: "/contact" },
  { name: "Partner Program", href: "/partner-program" },
];

// Mobile: a simple disclosure inside the slide-out menu.
function MobileShopMenu({ active, onNavigate }) {
  return (
    <details className="group/shop">
      <summary className={`flex cursor-pointer list-none items-center justify-between gap-1 rounded-lg px-4 py-3.5 text-sm font-semibold [&::-webkit-details-marker]:hidden ${active ? "bg-primary text-white" : "text-primary hover:bg-primary/5"}`}>
        Shop
        <ChevronDown size={15} aria-hidden="true" className="transition-transform duration-[380ms] group-open/shop:rotate-180" />
      </summary>
      <ul className="mt-1 ml-4 space-y-0.5 border-l border-[var(--hairline)] pl-2">
        {SHOP_CATEGORIES.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              className="text-primary flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-primary/5"
            >
              <span className="grid size-8 place-items-center rounded-lg bg-[var(--mist)]">
                <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}

// Desktop: opens on hover, on click and on keyboard focus.
function ShopMenu() {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef(null);
  const ref = useRef(null);

  const show = () => {
    clearTimeout(closeTimer.current);
    setOpen(true);
  };

  // A short delay lets the pointer travel from "Shop" into the panel.
  const hide = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(false), 140);
  };

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event) => {
      if (!ref.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={show}
      onMouseLeave={hide}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          setOpen(false);
          ref.current.querySelector("button").focus();
        }
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls="shop-menu"
        onClick={() => setOpen((current) => !current)}
        className={`text-primary flex items-center gap-1.5 rounded-full px-3 py-2 font-sans text-[15px] font-semibold whitespace-nowrap transition-colors duration-150 xl:px-4 xl:text-[17px] ${open ? "bg-primary/5" : "hover:bg-primary/5"}`}
      >
        Shop
        <ChevronDown
          size={16}
          strokeWidth={2.2}
          aria-hidden="true"
          className={`transition-transform duration-[380ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${open ? "rotate-180" : ""}`}
        />
      </button>

      {/* pt-3 bridges the gap so the menu stays open while the pointer moves down */}
      <div
        id="shop-menu"
        className={`shop-menu absolute top-full left-1/2 z-30 w-[min(360px,92vw)] pt-3 ${open ? "shop-menu--open" : ""}`}
      >
        <div className="shop-menu-panel relative rounded-[18px] border border-[var(--hairline)] bg-white p-2.5">
          <span aria-hidden="true" className="shop-menu-caret" />

          <ul className="relative grid gap-1">
            {SHOP_CATEGORIES.map(({ href, label, description, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  tabIndex={open ? 0 : -1}
                  onClick={() => setOpen(false)}
                  className="shop-menu-item group/item flex items-center gap-3.5 rounded-[14px] p-3"
                >
                  <span className="shop-menu-icon grid size-11 shrink-0 place-items-center rounded-[12px]">
                    <Icon size={20} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-text flex items-center gap-1.5 font-sans text-[15px] font-semibold">
                      {label}
                      <ArrowRight
                        size={14}
                        aria-hidden="true"
                        className="text-primary -translate-x-1 opacity-0 transition-[opacity,transform] duration-150 group-hover/item:translate-x-0 group-hover/item:opacity-100 group-focus-visible/item:translate-x-0 group-focus-visible/item:opacity-100"
                      />
                    </span>
                    <span className="text-muted mt-1 block text-[13px] leading-snug">
                      {description}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>

        </div>
      </div>
    </div>
  );
}

function MobileSidebar({ open, onClose, pathname }) {
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open, onClose]);

  return (
    <div
      className={`fixed inset-0 z-[100] lg:hidden ${
        open ? "visible" : "invisible delay-300"
      }`}
      aria-hidden={!open}
    >
      <div
        onClick={onClose}
        className={`bg-[#151b22]/35 absolute inset-0 backdrop-blur-[3px] transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      <aside
        id="mobile-navigation"
        aria-label="Mobile navigation"
        aria-modal="true"
        role="dialog"
        inert={!open}
        className={`border-primary/10 absolute inset-y-0 right-0 flex w-[min(360px,90vw)] flex-col border-l bg-white shadow-[-20px_0_60px_rgba(17,21,35,0.15)] transition-transform duration-300 ease-in-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="border-primary/10 flex items-center justify-between border-b px-5 py-4">
          <Link href="/" onClick={onClose} aria-label="Voltera Sciences home">
            <Image
              src="/assets-v/voltera-reference-logo.png"
              alt="Voltera Sciences"
              width={2176}
              height={723}
              className="h-auto w-[160px] max-w-full object-contain"
            />
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="border-primary/10 bg-primary/5 text-primary hover:bg-primary flex size-10 items-center justify-center rounded-full border transition-colors duration-300 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <nav
          aria-label="Sidebar navigation"
          className="flex-1 overflow-y-auto px-4 py-6"
        >
          <p className="text-primary mb-4 px-3 font-sans text-[10px] font-bold tracking-[0.18em] uppercase">
            Explore Voltera Sciences
          </p>

          <div className="space-y-1.5">
            {navLinks.map((link) => {
              const active =
                pathname === link.href ||
                (link.href !== "/" && pathname.startsWith(`${link.href}/`));

              if (link.href === "/shop") return <MobileShopMenu key={link.href} active={active} onNavigate={onClose} />;

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={onClose}
                  aria-current={active ? "page" : undefined}
                  className={`group flex items-center justify-between rounded-lg border px-4 py-3.5 font-sans text-[14px] font-semibold transition-all duration-300 ${
                    active
                      ? "border-primary bg-primary text-white"
                      : "hover:border-primary/10 hover:bg-primary/5 hover:text-primary border-transparent text-black"
                  }`}
                >
                  {link.name}

                  <ChevronRight
                    size={17}
                    className={`transition-transform duration-300 group-hover:translate-x-1 ${
                      active ? "text-white" : "text-primary/50"
                    }`}
                  />
                </Link>
              );
            })}
          </div>

          <div className="border-primary/10 mt-7 border-t pt-6">
            <p className="text-primary mb-4 px-3 font-sans text-[10px] font-bold tracking-[0.18em] uppercase">
              Your Account
            </p>

            <Link
              href="/account"
              onClick={onClose}
              className="group hover:border-primary/10 hover:bg-primary/5 hover:text-primary flex items-center gap-3 rounded-lg border border-transparent px-4 py-3.5 font-sans text-[14px] font-semibold text-black transition-all duration-300"
            >
              <span className="bg-primary/5 text-primary flex size-9 items-center justify-center rounded-lg">
                <UserRound size={19} />
              </span>
              My Account
              <ChevronRight
                size={17}
                className="text-primary/50 ml-auto transition-transform duration-300 group-hover:translate-x-1"
              />
            </Link>
          </div>
        </nav>

        <div className="border-t border-[var(--hairline)] bg-[var(--mist)] px-5 py-5 text-text">
          <div className="flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary">
              <FlaskConical size={17} className="text-white" />
            </div>

            <div>
              <p className="font-sans text-[12px] font-bold text-primary">
                Research Use Only
              </p>

              <p className="mt-1.5 font-sans text-[11px] leading-relaxed text-muted">
                For laboratory and in-vitro research use only. Not for human or
                animal consumption.
              </p>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

export default function Header() {
  const pathname = usePathname();
  const { campaignOn } = useCatalog();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [hidden, setHidden] = useState(false);

  // Every screen size: the header slides away while scrolling down and
  // comes back as soon as the visitor scrolls up.
  useEffect(() => {
    let lastY = window.scrollY;

    const onScroll = () => {
      const y = Math.max(0, window.scrollY);

      if (y < 10) {
        setHidden(false);
        lastY = y;
        return;
      }

      if (Math.abs(y - lastY) < 4) return;
      setHidden(y > lastY);
      lastY = y;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const { openCart, itemCount, hydrated } = useCart();
  const cartCount = hydrated ? itemCount : 0;

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  return (
    <>
      <PaymentNotice />
      <AnnouncementBar christmas={campaignOn || pathname.startsWith("/christmas")} />

      <header
        className={`sticky top-0 z-50 h-0 w-full transition-transform duration-300 ease-out has-[:focus-visible]:translate-y-0 motion-reduce:transition-none ${
          hidden && !searchOpen ? "-translate-y-32" : "translate-y-0"
        }`}
      >
        <div className="pt-1">
          <div className="site-header">
            <div className="relative grid h-[60px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 lg:h-[72px] lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:px-8">
              <Link
                href="/"
                aria-label="Voltera Sciences home"
                className="flex min-w-0 items-center"
              >
                <Image
                  src="/assets-v/voltera-reference-logo.png"
                  alt="Voltera Sciences"
                  width={2176}
                  height={723}
                  priority
                  className="h-auto w-[165px] max-w-full object-contain lg:w-[200px]"
                />
              </Link>

              <nav
                aria-label="Main navigation"
                className="hidden items-center justify-center gap-1 lg:flex xl:gap-2"
              >
                {navLinks.map((link) => {
                  const active = pathname === link.href;
                  if (link.href === "/shop") return <ShopMenu key={link.href} />;

                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={`rounded-full px-3 py-2 font-sans text-[15px] font-semibold whitespace-nowrap transition-colors duration-300 xl:px-4 xl:text-[17px] text-primary hover:bg-primary/5`}
                    >
                      {link.name}
                    </Link>
                  );
                })}
              </nav>

              <div className="flex items-center justify-end gap-0.5 sm:gap-2">
                <button
                  type="button"
                  data-header-search-trigger
                  onClick={() => {
                    setSearchOpen((current) => !current);
                    setMenuOpen(false);
                  }}
                  aria-label={searchOpen ? "Close search" : "Open search"}
                  aria-expanded={searchOpen}
                  aria-controls="header-search"
                  className="site-header-icon flex size-10 shrink-0 items-center justify-center sm:size-11"
                >
                  {searchOpen ? (
                    <X size={24} strokeWidth={1.7} />
                  ) : (
                    <Search size={24} strokeWidth={1.7} />
                  )}
                </button>

                <Link
                  href="/account"
                  aria-label="My account"
                  className="site-header-icon flex size-10 shrink-0 items-center justify-center sm:size-11"
                >
                  <UserRound size={24} strokeWidth={1.7} />
                </Link>

                <button
                  type="button"
                  onClick={openCart}
                  aria-label={`Open shopping cart, ${cartCount} items`}
                  className="site-header-icon relative hidden size-11 shrink-0 items-center justify-center lg:flex"
                >
                  <ShoppingBag size={24} strokeWidth={1.7} />

                  {cartCount > 0 && (
                    <span className="absolute bg-primary -top-0.5 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 font-sans text-[10px] font-bold text-white">
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(true);
                    setSearchOpen(false);
                  }}
                  aria-label="Open navigation menu"
                  aria-expanded={menuOpen}
                  aria-controls="mobile-navigation"
                  className="site-header-icon flex size-10 shrink-0 items-center justify-center sm:size-11 lg:hidden"
                >
                  <Menu size={26} strokeWidth={1.7} />
                </button>
              </div>
            </div>
          </div>
        </div>

        <HeaderSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
      </header>

      <MobileSidebar
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        pathname={pathname}
      />
    </>
  );
}
