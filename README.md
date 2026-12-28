# CryptoApp

Use Node.js 24. Install with `npm ci`, start Vite with `npm start`, run
`node --test` to check the API, and run `npm run build` to produce `dist/`.

## API configuration

Copy `.env.example` to `.env.local` and set `RAPIDAPI_KEY` to a newly issued
RapidAPI key with access to Coinranking and Bing News Search.
Restart Vite after changing the value. Do not prefix it with `VITE_`.
Replace previously committed credentials at the provider.

For production, set `RAPIDAPI_KEY` in the Netlify project's production
environment. Select the Functions scope if your plan supports it. Keep
the production key out of deploy previews. Redeploy after every change
and check that `/api/market?type=coins&count=10` returns a coin list.

The frontend calls `/api/market` on the same origin. A static-only upload
does not include that endpoint. Both Vite development and preview serve
the same handler locally. Missing configuration returns HTTP 503.
