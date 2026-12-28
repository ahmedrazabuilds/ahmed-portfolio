// Local runner: `npm run dev` (Vite middleware) and `npm start`
// (production build from dist/). On Vercel this file is not used —
// api/index.mjs exposes the same Express app as a serverless function and
// Vercel serves the frontend from dist/ itself.
import fs from "node:fs";
import path from "node:path";
import { app, configError, PORT, PRODUCTION, ROOT, USE_SUPABASE } from "./app.mjs";

async function start() {
  const problem = configError();
  if (problem) {
    console.error("");
    console.error(`  ${problem}`);
    console.error("  .env.example dekho, ya README ka Supabase wala hissa parho.");
    console.error("");
    process.exit(1);
  }
  if (PRODUCTION) {
    const dist = path.join(ROOT, "dist");
    if (!fs.existsSync(path.join(dist, "index.html"))) {
      console.error("dist/index.html not found. Run `npm.cmd run build` first, then `npm.cmd start`.");
      process.exit(1);
    }
    const express = (await import("express")).default;
    app.use(express.static(dist));
    app.use((req, res, next) => {
      if (req.method === "GET" && !req.path.startsWith("/api/") && !req.path.startsWith("/uploads/")) {
        return res.sendFile(path.join(dist, "index.html"));
      }
      next();
    });
  } else {
    const { createServer } = await import("vite");
    const vite = await createServer({
      root: ROOT,
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }
  app.listen(PORT, () => {
    console.log("");
    console.log("  Ahmed Raza Shaikh — Portfolio");
    console.log(`  Local:   http://localhost:${PORT}`);
    console.log(PRODUCTION ? "  Mode:    production (dist/)" : "  Mode:    development (Vite)");
    console.log(
      USE_SUPABASE
        ? "  Data:    Supabase (portfolio_store table + portfolio-uploads bucket)"
        : "  Data:    local data/portfolio.json (dev only — production mein Supabase lazmi hai)",
    );
    console.log("  Stop:    Ctrl+C");
    console.log("");
  });
}
start().catch((err) => {
  console.error(err);
  process.exit(1);
});
