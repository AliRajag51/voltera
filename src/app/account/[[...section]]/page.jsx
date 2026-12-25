import { Suspense } from "react";
import AccountClient from "@/components/account/AccountClient";
import { googleConfig } from "@/lib/wp/google-auth";

export const metadata = {
  title: "My Account | Voltera Sciences",
  description: "Manage your Voltera Sciences account.",
};

export default async function AccountPage({ params }) {
  const { section = [] } = await params;
  return (
    <Suspense
      fallback={
        <main className="text-primary min-h-screen bg-white p-10">
          Loading your account...
        </main>
      }
    >
      <AccountClient
        section={section[0] || "dashboard"}
        googleLogin={googleConfig() !== null}
      />
    </Suspense>
  );
}
