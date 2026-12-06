import express from "express";
import helmet from "helmet";
import { existsSync } from "node:fs";
import { createApp } from "./app.js";
export function createWebApp(directory, config = {}) {
  const app = express();
  app.set("trust proxy", 1);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:", "blob:"],
          connectSrc: [
            "'self'",
            "https://*.supabase.co",
            "wss://*.supabase.co",
          ],
          fontSrc: ["'self'", "data:"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
    }),
  );
  const api = createApp(config);
  api.set("trust proxy", 1);
  app.use("/api", api);

  if (!existsSync(directory + "index.html"))
    throw Error("Web export is missing. Run npm run build:web first.");
  app.use(
    express.static(directory, {
      setHeaders(res, path) {
        res.setHeader(
          "Cache-Control",
          path.includes("_expo") || /\.(webp|png|jpg|woff2?)$/.test(path)
            ? "public, max-age=31536000, immutable"
            : "no-cache",
        );
      },
    }),
  );
  app.use(["/assets", "/_expo"], (_req, res) =>
    res.status(404).json({ message: "Asset not found." }),
  );
  app.get("/{*path}", (req, res, next) => {
    if (!req.accepts("html")) return next();
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(directory + "index.html");
  });
  return app;
}
