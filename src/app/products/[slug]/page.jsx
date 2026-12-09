import { notFound } from "next/navigation";
import ProductDetails from "@/components/ProductDetails";
import { getCatalog, getCatalogProduct } from "@/lib/wp/catalog";

// Product pages are regenerated from WooCommerce in the background.
export const revalidate = 300;

export async function generateStaticParams() {
  const products = await getCatalog().catch(() => []);
  return products
    .filter((product) => product.active !== false)
    .map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getCatalogProduct(slug).catch(() => null);

  if (!product || product.active === false) {
    return { title: "Product Not Found | Voltera Sciences" };
  }

  return {
    title: `${product.name} | Voltera Sciences`,
    description:
      product.description || `${product.name} — For laboratory research use only.`,
  };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const product = await getCatalogProduct(slug).catch(() => null);

  if (!product || product.active === false) notFound();

  return <ProductDetails product={product} />;
}
