import { BlogIndex, blogIndexMetadata } from "./BlogIndex";

export const revalidate = 3600;

export async function generateMetadata() {
  return blogIndexMetadata(1);
}

export default function BlogPage() {
  return <BlogIndex page={1} />;
}
