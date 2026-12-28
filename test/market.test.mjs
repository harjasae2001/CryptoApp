import test from "node:test";
import assert from "node:assert/strict";
import handler, { config, serve } from "../netlify/functions/market.mjs";

const key = "test-only-placeholder";
function request(query = "type=coins&count=10", method = "GET") {
  return new Request("https://example.org/api/market?" + query, { method });
}

test("the deployed route reads RAPIDAPI_KEY only on the server", async (t) => {
  assert.equal(config.path, new URL(request().url).pathname);
  const original = process.env.RAPIDAPI_KEY;
  t.after(() => {
    if (original === undefined) delete process.env.RAPIDAPI_KEY;
    else process.env.RAPIDAPI_KEY = original;
  });
  const upstream = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ data: { coins: [] } })
  );

  delete process.env.RAPIDAPI_KEY;
  assert.equal((await handler(request())).status, 503);
  assert.equal(upstream.mock.callCount(), 0);

  process.env.RAPIDAPI_KEY = key;
  const result = await handler(request());
  assert.equal(result.status, 200);
  assert.equal(upstream.mock.callCount(), 1);
  const [, options] = upstream.mock.calls[0].arguments;
  assert.equal(options.headers["X-RapidAPI-Key"], key);
  assert.ok(!(await result.text()).includes(key));
});

test("rejects missing keys, unknown parameters and non-GET requests locally", async () => {
  let called = false;
  const send = () => { called = true; };
  assert.equal((await serve(request(), "", send)).status, 503);
  assert.equal((await serve(request("type=coins&count=10&extra=1"), key, send)).status, 400);
  assert.equal((await serve(request("bad=1"), key, send)).status, 400);
  assert.equal((await serve(request(undefined, "POST"), key, send)).status, 405);
  assert.equal(called, false);
});

test("keeps provider errors and reflected credentials out of responses", async () => {
  for (const send of [
    () => Response.json({ info: key }),
    () => Response.json({ error: key }, { status: 403 }),
    () => { throw new Error(key); },
  ]) {
    const result = await serve(request(), key, send);
    assert.equal(result.status, 502);
    assert.ok(!(await result.text()).includes(key));
  }
});

test("uses only supported provider routes and never follows redirects", async () => {
  const routes = [
    ["type=coins&count=10", "coinranking1.p.rapidapi.com", "/coins"],
    ["type=coin&id=btc", "coinranking1.p.rapidapi.com", "/coin/btc"],
    ["type=history&id=btc&period=7d", "coinranking1.p.rapidapi.com", "/coin/btc/history"],
    ["type=exchanges&id=btc", "coinranking1.p.rapidapi.com", "/coin/btc/exchanges"],
    ["type=news&q=Bitcoin&count=6", "bing-news-search1.p.rapidapi.com", "/news/search"],
  ];
  for (const [query, host, path] of routes) {
    let upstream;
    const result = await serve(request(query), key, (url, options) => {
      upstream = { url, options };
      return Response.json({ results: [] }, { headers: { "x-private": key } });
    });
    assert.equal(result.status, 200);
    assert.equal(upstream.url.origin, "https://" + host);
    assert.equal(upstream.url.pathname, path);
    assert.equal(upstream.options.redirect, "error");
    assert.equal(upstream.options.headers["X-RapidAPI-Key"], key);
    assert.equal(result.headers.get("x-private"), null);
    assert.deepEqual(await result.json(), { results: [] });
  }
});
