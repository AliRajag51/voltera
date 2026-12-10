import PageHero from "@/components/PageHero";
import KitBuilder from "@/components/kit/KitBuilder";
import { getBogoOffer } from "@/lib/wp/bogo";

export const metadata = {
  title: "Build Your Own Kit | Voltera Sciences",
  description:
    "Create a customized research kit by selecting compounds from the Voltera Sciences research catalog.",
};

export default async function BuildYourOwnKitPage({ searchParams }) {
  const [params, bogoOffer] = await Promise.all([searchParams, getBogoOffer()]);
  // "Edit kit" in the cart opens the builder on that kit.
  const editKit = typeof params?.edit === "string" ? params.edit : "";

  return (
    <main className="min-h-screen">
      <PageHero
        breadcrumb="Build Your Own Kit"
        title="Build Your"
        highlight="Own Kit."
        description="Create your own research collection. Select your preferred compounds and add them to your cart together."
      />

      <KitBuilder key={editKit} bogoOffer={bogoOffer} editKit={editKit} />
    </main>
  );
}
