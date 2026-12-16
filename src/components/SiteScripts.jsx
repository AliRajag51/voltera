"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import {
  GA4_ID,
  GTM_ID,
  META_PIXEL_IDS,
  STAPE_GTM_ID,
  STAPE_URL,
  TAWK,
  trackPageView,
} from "@/lib/tracking";

/*
 * Google Tag Manager, Meta Pixel and Tawk.to live chat — the same accounts the
 * WordPress site uses. Everything loads after the page is interactive, so none
 * of it can delay or break rendering; if a script is blocked, the site works
 * exactly the same without it.
 */

const pixelInit = META_PIXEL_IDS.map((id) => `fbq('init','${id}');`).join("");

function researcherVerified() {
  return document.documentElement.getAttribute("data-researcher") === "ok";
}

export default function SiteScripts() {
  const pathname = usePathname();
  const firstView = useRef(true);
  const [chatAllowed, setChatAllowed] = useState(false);

  // GTM and the Pixel record the first page view themselves; count each
  // in-app navigation after that.
  useEffect(() => {
    if (firstView.current) {
      firstView.current = false;
      return;
    }
    trackPageView(pathname);
  }, [pathname]);

  // Live chat appears only once the researcher gate has been passed, so its
  // bubble never sits on top of the gate.
  useEffect(() => {
    if (researcherVerified()) {
      setChatAllowed(true);
      return;
    }
    const allow = () => setChatAllowed(true);
    window.addEventListener("researcher-gate:accepted", allow);
    return () => window.removeEventListener("researcher-gate:accepted", allow);
  }, []);

  return (
    <>
      <Script id="gtm" strategy="afterInteractive">
        {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`}
      </Script>

      {/* The ads agency's container. It reads the same dataLayer, so gtm.start
          (pushed above) is not sent a second time. */}
      <Script
        id="gtm-stape"
        strategy="afterInteractive"
        src={`${STAPE_URL}/gtm.js?id=${STAPE_GTM_ID}`}
      />

      {/* GA4 counts in-app page changes itself (enhanced measurement). */}
      <Script
        id="ga4-src"
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`}
      />
      <Script id="ga4" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA4_ID}');`}
      </Script>

      <Script id="meta-pixel" strategy="afterInteractive">
        {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');${pixelInit}fbq('track','PageView');`}
      </Script>

      {chatAllowed && (
        <>
          <Script id="tawk-config" strategy="afterInteractive">
            {`window.Tawk_API=window.Tawk_API||{};window.Tawk_LoadStart=new Date();window.Tawk_API.customStyle={visibility:{desktop:{position:'bl',xOffset:20,yOffset:20},mobile:{position:'bl',xOffset:10,yOffset:10}}};`}
          </Script>
          <Script
            id="tawk"
            strategy="afterInteractive"
            src={`https://embed.tawk.to/${TAWK.propertyId}/${TAWK.widgetId}`}
            crossOrigin="anonymous"
          />
        </>
      )}
    </>
  );
}
