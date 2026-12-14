import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";

const require = createRequire(import.meta.url);
const swaggerUiDir = path.dirname(
  require.resolve("swagger-ui-dist/package.json"),
);

const pageDir = fileURLToPath(new URL(".", import.meta.url));
const openApiDir = fileURLToPath(new URL("../../docs/", import.meta.url));

// Only the files the page loads, so that the package's own demo page and
// other files stay hidden.
const swaggerUiFiles = [
  "swagger-ui.css",
  "swagger-ui-bundle.js",
  "favicon-32x32.png",
  "favicon-16x16.png",
];

export const docsRouter = Router();

// sendFile gets a file name and a root: with a full path, send rejects any
// folder in it that starts with a dot, such as ~/.claude/worktrees/.
docsRouter.get("/", (_req, res) => {
  res.sendFile("index.html", { root: pageDir });
});

docsRouter.get("/openapi.yaml", (_req, res) => {
  res.sendFile("openapi.yaml", { root: openApiDir });
});

for (const file of swaggerUiFiles) {
  docsRouter.get(`/${file}`, (_req, res) => {
    res.sendFile(file, { root: swaggerUiDir });
  });
}
