import boutique from "@/data/boutique.json";

export default function robots() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || boutique.url;
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${base}/sitemap.xml` };
}