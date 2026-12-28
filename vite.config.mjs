import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { config, serve } from "./netlify/functions/market.mjs";

// Mirror the production function in both Vite development and preview.
function installApi(server) {
  const { mode, root } = server.config;
  const { RAPIDAPI_KEY } = loadEnv(mode, root, "RAPIDAPI_KEY");
  server.middlewares.use(config.path, async (req, res) => {
    const request = new Request(new URL(req.url, "http://localhost"), { method: req.method });
    const response = await serve(request, RAPIDAPI_KEY);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(await response.text());
  });
}

export default defineConfig({
  plugins: [
    react(),
    { name: "local-market", configureServer: installApi, configurePreviewServer: installApi },
  ],
});
