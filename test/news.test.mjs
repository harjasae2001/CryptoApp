import test from "node:test";
import assert from "node:assert/strict";
import { serve } from "../netlify/functions/market.mjs";

function request(q = "Cryptocurrency", count = "12") {
  const params = new URLSearchParams({ type: "news", q, count });
  return new Request("https://example.org/api/market?" + params);
}

const sample = {
  title: "Markets &amp; tokens",
  source: "Example",
  link: "https://example.org/story",
  description: "&lt;p&gt;An update&lt;/p&gt;",
  pubDate: "2026-01-01T12:00:00Z",
};

test("news requests are keyless and category names stay in the query parameter", async () => {
  for (const [q, term, key] of [
    ["Cryptocurrency", "crypto", undefined],
    ["Bitcoin & Ethereum", "Bitcoin & Ethereum", "private-placeholder"],
  ]) {
    let sent;
    const result = await serve(request(q), key, (url, options) => {
      sent = { url, options };
      return Response.json({ articles: [sample] });
    });
    assert.equal(result.status, 200);
    assert.equal(sent.url.origin + sent.url.pathname, "https://cryptocurrency.cv/api/search");
    assert.equal(sent.url.searchParams.get("q"), term);
    assert.deepEqual(sent.options.headers, { Accept: "application/json" });
    assert.equal(sent.options.redirect, "error");
    assert.equal(result.headers.get("Netlify-Vary"), "query");
  }
});

test("homepage and category feeds are newest-first with the requested limit", async () => {
  const articles = Array.from({ length: 15 }, (_, i) => ({
    ...sample, link: sample.link + i, title: "Story " + i,
    pubDate: new Date(Date.parse(sample.pubDate) + i * 60000).toISOString(),
  }));
  for (const count of [6, 12]) {
    const response = await serve(request("Bitcoin", count), null, () => Response.json({ articles }));
    const data = await response.json();
    assert.equal(data.articles.length, count);
    assert.equal(data.articles[0].title, "Story 14");
  }
});

test("drops invalid links, duplicate stories, bad dates, markup and unsafe images", async () => {
  const articles = [
    null, { ...sample, link: "javascript:void(0)" }, { ...sample, pubDate: "invalid" },
    { ...sample, imageUrl: "data:image/png;base64,invalid" },
    sample, { ...sample, link: "https://example.org/other" },
  ];
  const response = await serve(request(), "", () => Response.json({ articles }));
  assert.deepEqual((await response.json()).articles, [{
    title: "Markets & tokens", source: "Example", url: sample.link,
    published: Date.parse(sample.pubDate), summary: "An update",
  }]);
});

test("invalid requests never call the provider", async () => {
  let called = false;
  for (const req of [request("  "), request("a".repeat(101)), request("BTC", "99")]) {
    const response = await serve(req, "", () => { called = true; });
    assert.equal(response.status, 400);
  }
  assert.equal(called, false);
});

test("distinguishes no matching results from failed or malformed upstream responses", async () => {
  const empty = await serve(request(), "", () => Response.json({ articles: [] }));
  assert.equal(empty.status, 200);
  assert.deepEqual(await empty.json(), { articles: [] });
  for (const send of [
    () => Response.json({ error: "internal" }, { status: 429 }),
    () => Response.json({ unexpected: true }),
    () => new Response("not JSON"),
    () => { throw new Error("internal"); },
  ]) {
    const response = await serve(request(), "", send);
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: "News unavailable" });
  }
});
