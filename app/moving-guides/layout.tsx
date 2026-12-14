import Link from "next/link";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-5xl text-green-950 [&_article]:mx-auto [&_article]:max-w-3xl [&_article]:py-12 [&_article_h1]:mt-6 [&_article_h1]:text-4xl [&_article_h1]:font-black [&_article_h2]:mt-8 [&_article_h2]:text-2xl [&_article_h2]:font-bold [&_article_p]:mt-3 [&_article_p]:leading-7 [&_article_a]:font-semibold [&_article_a]:underline">
      {children}
      <nav className="mb-10 flex flex-wrap gap-6 rounded-xl bg-green-950 p-6 font-bold text-white">
        <Link href="/estimator">Calculate moving costs →</Link>
        <Link href="/quote">Request a quote →</Link>
      </nav>
    </div>
  );
}
