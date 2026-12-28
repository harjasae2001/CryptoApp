// Only return the fields the cards need. Keep publisher HTML out of the UI.
function plainText(value) {
  if (typeof value !== "string") return "";
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#0*39;|&#x27;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function httpsUrl(value) {
  if (typeof value !== "string" || !URL.canParse(value)) return;
  const url = new URL(value);
  if (url.protocol === "https:" && !url.username && !url.password) return url.href;
}

function normalize(articles, count) {
  const seen = new Set();
  const stories = [];
  for (const item of articles) {
    const url = httpsUrl(item?.link);
    const title = plainText(item?.title);
    const published = Date.parse(item?.pubDate);
    if (!url || !title || !Number.isFinite(published) || seen.has(url) || seen.has(title)) continue;
    seen.add(url);
    seen.add(title);
    const summary = plainText(item.description);
    stories.push({
      url,
      title,
      summary: summary.startsWith(title) ? summary.slice(title.length).trim() : summary,
      source: plainText(item.source) || new URL(url).hostname,
      image: httpsUrl(item.imageUrl),
      published,
    });
  }
  return stories.sort((a, b) => b.published - a.published).slice(0, count);
}

export async function newsResponse(params, send) {
  const q = params.get("q")?.trim();
  const count = params.get("count");
  if (params.size !== 3 || !q || q.length > 100 || !["6", "12"].includes(count)) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const url = new URL("https://cryptocurrency.cv/api/search");
  url.searchParams.set("q", q === "Cryptocurrency" ? "crypto" : q);
  url.searchParams.set("limit", "30");
  try {
    const response = await send(url, {
      headers: { Accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) {
      const { articles } = await response.json();
      if (Array.isArray(articles)) {
        const stories = normalize(articles, Number(count));
        if (!articles.length || stories.length) {
          return Response.json({ articles: stories }, {
            headers: {
              "Cache-Control": "public, max-age=60",
              "Netlify-CDN-Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
              "Netlify-Vary": "query",
            },
          });
        }
      }
    }
  } catch {
    // Never return provider errors to the client.
  }
  return Response.json({ error: "News unavailable" }, { status: 502 });
}
