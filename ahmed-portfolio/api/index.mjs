// Vercel serverless entry point. vercel.json rewrites /api/* and
// /uploads/* here; the Express app in server/app.mjs handles both.
// The frontend is built by Vite and served by Vercel from dist/.
import app from "../server/app.mjs";

export default app;
