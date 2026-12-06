import { fileURLToPath } from "node:url";
import { createWebApp } from "./web-app.js";
const app = createWebApp(
  fileURLToPath(new URL("../../client/dist/", import.meta.url)),
);
const server = app.listen(Number(process.env.PORT ?? 4000), "0.0.0.0", () =>
  console.log("Top Cut web and API are ready"),
);
process.on("SIGTERM", () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 25000).unref();
});
