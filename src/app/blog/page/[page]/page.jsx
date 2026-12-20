import { notFound, permanentRedirect } from "next/navigation";
import { BlogIndex, blogIndexMetadata } from "../../BlogIndex";

export const revalidate = 3600;

function pageNumber(value) {
  return /^\d+$/.test(value) ? Number(value) : NaN;
}

export async function generateMetadata({ params }) {
  const page = pageNumber((await params).page);
  return Number.isFinite(page) && page > 1 ? blogIndexMetadata(page) : {};
}

export default async function BlogListPage({ params }) {
  const page = pageNumber((await params).page);
  if (page === 1) permanentRedirect("/blog");
  if (!Number.isFinite(page) || page < 1) notFound();
  return <BlogIndex page={page} />;
}
