import { notFound } from "next/navigation";
import ProductDetails from "@/components/ProductDetails";
import ProductViewTracker from "@/components/ProductViewTracker";
import { getCatalogProduct } from "@/lib/wp/catalog";
import { seoFor } from "@/lib/wp/seo";

// Product pages are regenerated from WooCommerce in the background.
export const revalidate = 300;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getCatalogProduct(slug).catch(() => null);

  if (!product || product.active === false) {
    return { title: "Product Not Found | Voltera Sciences" };
  }

  return seoFor("product", slug, `/products/${slug}`, {
    title: `${product.name} | Voltera Sciences`,
    description:
      product.description || `${product.name} — For laboratory research use only.`,
  });
}

export default async function ProductPage({ params, searchParams }) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  // Opened from Build Your Own Kit, which has its own 5 / 10 discount.
  const fromKit = query?.from === "kit";
  const product = await getCatalogProduct(slug).catch(() => null);

  if (!product || product.active === false) notFound();

  return (
    <>
      <ProductViewTracker productId={product.id} />
      <ProductDetails product={product} fromKit={fromKit} />
    </>
  );
}
