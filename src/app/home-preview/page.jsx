import { notFound, redirect } from "next/navigation";
import { adminAccess } from "@/lib/wp/admin";
import HomePreview from "./HomePreview";
import Snowfall from "./Snowfall";

/*
 * Draft of the next home page (Christmas), for WordPress administrators only.
 * The live home page is src/app/page.jsx and is not affected by this one.
 *
 * Signed out: the usual sign-in popup, which returns here afterwards.
 * Signed in without the administrator role: "not found".
 */

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Home Preview",
  robots: { index: false, follow: false, noarchive: true, nosnippet: true },
};

export default async function HomePreviewPage() {
  const access = await adminAccess();
  if (access === "guest") redirect("/?catalog=locked&return_to=%2Fhome-preview");
  if (access !== "admin") notFound();

  return (
    <>
      <Snowfall />
      <HomePreview serverNow={Date.now()} />
    </>
  );
}
