import type { Metadata } from "next";
export const origin = "https://www.floremoval.com";
export function seo(
  path: string,
  heading: string,
  description: string,
): Metadata {
  const title = heading + " | FloRemoval";
  const url = new URL(path, origin).href;
  const images = [
    {
      url: origin + "/og-image.png",
      width: 1024,
      height: 1024,
      alt: "FloRemoval Ireland",
    },
  ];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "FloRemoval",
      type: "website",
      locale: "en_IE",
      images,
    },
    twitter: { card: "summary", title, description, images },
  };
}
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          ...data,
        }).replace(/</g, "\\u003c"),
      }}
    />
  );
}
