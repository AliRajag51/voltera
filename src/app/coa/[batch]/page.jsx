import { notFound } from "next/navigation";
import CertificatePage from "@/components/coa/CertificatePage";
import { certificatesOf } from "@/lib/coa-page";
import { getCatalog } from "@/lib/wp/catalog";

/* One certificate: the document beside its details. */

async function find(params) {
  const { batch } = await params;
  // A failed read is an error, not "no such certificate".
  const all = certificatesOf((await getCatalog()).filter((product) => product.active));
  const item = all.find(({ record }) => record.slug === batch.toLowerCase());
  return { item, all };
}

export async function generateMetadata({ params }) {
  const { item } = await find(params).catch(() => ({}));
  if (!item) return { title: "Certificate of Analysis" };
  return {
    title: `${item.product.name} COA, batch ${item.record.lot}`,
    description: `Certificate of analysis for ${item.product.name}, batch ${item.record.lot}. For laboratory research use only.`,
  };
}

export default async function CertificateRoute({ params }) {
  const { item, all } = await find(params);
  if (!item) notFound();
  const others = all.filter(
    ({ product, record }) => product.id === item.product.id && record !== item.record,
  );
  return <CertificatePage item={item} others={others} />;
}
