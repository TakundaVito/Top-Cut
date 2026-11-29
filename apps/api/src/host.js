import express from "express";
import helmet from "helmet";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { createApp } from "./app.js";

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
        connectSrc: ["'self'", "https://*.supabase.co", "wss://*.supabase.co"],
        fontSrc: ["'self'", "data:"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
  }),
);
const api = createApp();
api.set("trust proxy", 1);
app.use("/api", api);
const directory = fileURLToPath(new URL("../../client/dist/", import.meta.url));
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
app.get("/{*path}", (req, res, next) => {
  if (!req.accepts("html")) return next();
  res.setHeader("Cache-Control", "no-cache");
  res.sendFile(directory + "index.html");
});
const server = app.listen(Number(process.env.PORT ?? 4000), "0.0.0.0", () =>
  console.log("Top Cut web and API are ready"),
);
process.on("SIGTERM", () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 25000).unref();
});
