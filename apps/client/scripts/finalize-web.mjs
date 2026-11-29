import { readFile, writeFile } from "node:fs/promises";
const file = new URL("../dist/index.html", import.meta.url);
let html = await readFile(file, "utf8");
if (!html.includes("</head>"))
  throw Error("Expo web HTML template changed; metadata injection aborted.");
html = html.replace(
  "</head>",
  `<meta name="theme-color" content="#0b1012"/>
<meta name="color-scheme" content="dark"/>
<meta name="description" content="Find nearby barbers in Zimbabwe. Compare haircut styles, prices and available appointments with Top Cut."/>
<style id="topcut-theme">html,body,#root{background:#0b1012;color:#f2f4f1;color-scheme:dark}*:focus-visible{outline:2px solid #e7bd78;outline-offset:3px}</style></head>`,
);
await writeFile(file, html);
console.log("Top Cut dark first-paint styles and page metadata generated.");
