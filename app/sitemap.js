import boutique from "@/data/boutique.json";

export default function sitemap() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || boutique.url;
  return [{ url: base, lastModified: new Date(), changeFrequency: "weekly", priority: 1 }];
}