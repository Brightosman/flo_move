import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
const root = "https://www.floremoval.com";
const read = (p) => readFileSync(p, "utf8");
const pages = new Set(
  [...read("public/sitemap-0.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map(
    ([, s]) => {
      const url = new URL(s);
      assert.equal(url.origin, root);
      return url.pathname;
    },
  ),
);
const titles = new Set(),
  descriptions = new Set(),
  images = new Set(),
  seen = new Set(),
  queue = ["/"];
const html = (p) =>
  read(".next/server/app" + (p === "/" ? "/index" : p) + ".html");
for (const p of ["/signin", "/signup"]) {
  assert(!pages.has(p));
  assert.match(html(p), /name="robots" content="noindex/);
}
while (queue.length) {
  const p = queue.shift();
  if (seen.has(p)) continue;
  seen.add(p);
  assert(pages.has(p), "Missing from sitemap " + p);
  const h = html(p);
  const title = h.match(/<title>(.*?)<\/title>/)?.[1];
  const description = h.match(/name="description" content="(.*?)"/)?.[1];
  assert(title && !titles.has(title), "Missing or duplicate title " + p);
  assert(
    description && !descriptions.has(description),
    "Missing or duplicate description " + p,
  );
  titles.add(title);
  descriptions.add(description);
  assert.equal((h.match(/<h1[ >]/g) || []).length, 1, p);
  assert(!h.includes('name="robots" content="noindex'), p);
  for (const tag of ['rel="canonical" href', 'property="og:url" content']) {
    const url = h.split(tag + '="')[1]?.split('"')[0];
    assert(url && new URL(url).href === root + p, p + " " + tag + " " + url);
  }
  for (const [, json] of h.matchAll(
    /<script [^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs,
  ))
    JSON.parse(json);
  for (const [, href] of h.matchAll(/<a [^>]*href="(\/[^"]*)"/g)) {
    const path = new URL(href, root).pathname;
    if (!["/signin", "/signup"].includes(path)) queue.push(path);
  }
  for (const [, src] of h.matchAll(/<img [^>]*src="(\/[^"]*)"/g)) {
    const u = new URL(src, root);
    const file = u.searchParams.get("url") || u.pathname;
    assert(existsSync("public" + file), p + " missing " + file);
    images.add(file);
  }
}
assert.deepEqual(seen, pages);
console.log(
  "Passed SEO checks for",
  pages.size,
  "pages and",
  images.size,
  "image paths",
);
