const periods = ["3h", "24h", "7d", "30d", "3m", "1y", "3y", "5y"];

function upstream(params) {
  const type = params.get("type");
  const count = params.get("count");
  if (type === "coins" && params.size === 2 && ["10", "100"].includes(count)) {
    return `/coins?limit=${count}`;
  }
  if (type === "news" && params.size === 3 && ["6", "12"].includes(count)) {
    const q = params.get("q")?.trim();
    if (!q || q.length > 100) return;
    const query = new URLSearchParams({
      q, count, safeSearch: "Off", textFormat: "Raw", freshness: "Day",
    });
    return `/news/search?${query}`;
  }
  const id = params.get("id");
  if (!id || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) return;
  if (type === "coin" && params.size === 2) return `/coin/${id}`;
  if (type === "exchanges" && params.size === 2) return `/coin/${id}/exchanges`;
  const period = params.get("period");
  if (type === "history" && params.size === 3 && periods.includes(period)) {
    return `/coin/${id}/history?timePeriod=${period}`;
  }
}

export const config = { path: "/api/market" };

export default function handler(request) {
  return serve(request, process.env.RAPIDAPI_KEY);
}

export async function serve(request, key, send = fetch) {
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
  const path = upstream(new URL(request.url).searchParams);
  if (!path) return Response.json({ error: "Invalid request" }, { status: 400 });
  if (!key) return Response.json({ error: "Service not configured" }, { status: 503 });

  const news = path.startsWith("/news/");
  const host = news ? "bing-news-search1.p.rapidapi.com" : "coinranking1.p.rapidapi.com";
  const url = new URL(path, `https://${host}`);
  const headers = { "X-RapidAPI-Key": key, "X-RapidAPI-Host": host };
  if (news) headers["X-BingApis-SDK"] = "true";
  try {
    const response = await send(url, {
      headers,
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) {
      const data = await response.json();
      // Never forward provider headers, diagnostics or reflected credentials.
      if (!JSON.stringify(data).includes(key)) {
        return Response.json(data, { headers: { "Cache-Control": "public, max-age=60" } });
      }
    }
  } catch {
    // Upstream exceptions can contain the full authenticated request URL.
  }
  return Response.json({ error: "Service unavailable" }, { status: 502 });
}
