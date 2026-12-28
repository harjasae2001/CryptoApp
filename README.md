# CryptoApp

Use Node.js 24. Install with `npm ci`, start Vite with `npm start`, run
`node --test` to check the API, and run `npm run build` to produce `dist/`.

## API configuration

Copy `.env.example` to `.env.local` and set `RAPIDAPI_KEY` to a newly issued
RapidAPI key with access to Coinranking and Bing News Search.
Restart Vite after changing the value. Do not prefix it with `VITE_`.
Replace previously committed credentials at the provider.

For production, deploy the repository with Netlify Functions and set
`RAPIDAPI_KEY` in Netlify for the Functions runtime, then redeploy.
The frontend calls `/api/market` on the same origin. A static-only upload
does not include that endpoint. Both Vite development and preview serve
the same handler locally. Missing configuration returns HTTP 503.
