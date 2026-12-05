import express, { type Express } from "express";
import fs from "fs";
import path from "path";
import { sendAppHtml } from "./seo";

export function serveStatic(app: Express) {
  const distPath = path.resolve(__dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  const template = fs.readFileSync(path.resolve(distPath, "index.html"), "utf-8");

  // Static HTML for the public pages, rendered at build time (script/build.ts).
  const staticPagesPath = path.resolve(__dirname, "seo-static-pages.json");
  let staticPages: Record<string, string> = {};
  if (fs.existsSync(staticPagesPath)) {
    staticPages = JSON.parse(fs.readFileSync(staticPagesPath, "utf-8"));
  } else {
    console.warn("[SEO] seo-static-pages.json not found — public pages will load without static content");
  }

  // index: false so "/" goes through the SEO-aware HTML handler below.
  app.use(express.static(distPath, { index: false }));

  // Asset-looking addresses that don't exist are plain 404s, not the app.
  app.use((req, res, next) => {
    if (path.extname(req.path)) {
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
      return res.status(404).type("text/plain").send("Not found");
    }
    next();
  });

  // Every other address gets the app, with the right status and head tags.
  app.use("/{*path}", (req, res) => {
    sendAppHtml(req, res, template, (pagePath) => staticPages[pagePath] ?? null).catch(() => {
      res.status(500).end();
    });
  });
}
