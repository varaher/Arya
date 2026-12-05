// ─────────────────────────────────────────────────────────────────────────────
//  Search-engine handling for the web app.
//
//  - robots.txt and sitemap.xml (only real public pages on https://aryaai.in)
//  - www.aryaai.in → aryaai.in permanent redirect
//  - per-page <title>, description, canonical, Open Graph tags in the first
//    HTML response, plus readable static content for public pages
//  - private app screens: served normally, marked noindex (header + meta)
//  - unknown addresses: real 404 status, still showing the app's not-found page
//
//  Crawl rules are not a privacy control: private data stays behind login on
//  the API; noindex only keeps app screens out of search results.
// ─────────────────────────────────────────────────────────────────────────────
import type { Express, Request, Response, NextFunction } from "express";
import {
  SITE_ORIGIN,
  SITE_NAME,
  PUBLISHER,
  OG_IMAGE_PATH,
  PUBLIC_PAGES,
  PRIVATE_PAGE_TITLE,
  NOT_FOUND_TITLE,
  DEFAULT_DESCRIPTION,
  classifyRoute,
  canonicalUrl,
  type RouteKind,
} from "@shared/seo-pages";

const PREFERRED_HOST = new URL(SITE_ORIGIN).host; // aryaai.in
const NOINDEX = "noindex, nofollow";

export type StaticPageRenderer = (path: string) => string | null | Promise<string | null>;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function stripTrailingSlash(pathname: string): string {
  return pathname.length > 1 && pathname.endsWith("/") ? pathname.replace(/\/+$/, "") || "/" : pathname;
}

export function buildRobotsTxt(): string {
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    "",
    `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
    "",
  ].join("\n");
}

export function buildSitemapXml(): string {
  const urls = Object.values(PUBLIC_PAGES)
    .map((page) => `  <url>\n    <loc>${escapeHtml(canonicalUrl(page.path))}</loc>\n  </url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function structuredData(): string {
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: `${SITE_ORIGIN}/`,
      publisher: { "@type": "Organization", name: PUBLISHER },
    },
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: SITE_NAME,
      url: `${SITE_ORIGIN}/`,
      applicationCategory: "LifestyleApplication",
      operatingSystem: "Web",
      description: DEFAULT_DESCRIPTION,
      publisher: { "@type": "Organization", name: PUBLISHER },
    },
  ];
  // Escape "<" so the JSON can never close the script tag.
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

export function buildHeadTags(pathname: string, kind: RouteKind): string {
  const page = kind === "public" ? PUBLIC_PAGES[pathname] : null;
  const title = page ? page.title : kind === "not_found" ? NOT_FOUND_TITLE : PRIVATE_PAGE_TITLE;
  const description = page ? page.description : DEFAULT_DESCRIPTION;
  const image = `${SITE_ORIGIN}${OG_IMAGE_PATH}`;

  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
  ];

  if (page) {
    const url = canonicalUrl(page.path);
    tags.push(
      `<link rel="canonical" href="${escapeHtml(url)}" />`,
      `<meta name="robots" content="index, follow" />`,
      `<meta property="og:site_name" content="${SITE_NAME}" />`,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:locale" content="en_IN" />`,
      `<meta property="og:url" content="${escapeHtml(url)}" />`,
      `<meta property="og:title" content="${escapeHtml(page.title)}" />`,
      `<meta property="og:description" content="${escapeHtml(page.description)}" />`,
      `<meta property="og:image" content="${escapeHtml(image)}" />`,
      `<meta property="og:image:width" content="1280" />`,
      `<meta property="og:image:height" content="720" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:title" content="${escapeHtml(page.title)}" />`,
      `<meta name="twitter:description" content="${escapeHtml(page.description)}" />`,
      `<meta name="twitter:image" content="${escapeHtml(image)}" />`,
    );
    if (page.path === "/") tags.push(structuredData());
  } else {
    tags.push(`<meta name="robots" content="${NOINDEX}" />`);
  }

  return tags.join("\n    ");
}

const SEO_BLOCK = /<!--seo:start-->[\s\S]*?<!--seo:end-->/;
const ROOT_DIV = '<div id="root"></div>';

/**
 * Turns the app's index.html into the response for one address.
 * Returns the HTTP status to send with it.
 */
export async function renderAppHtml(
  template: string,
  rawPath: string,
  renderStatic?: StaticPageRenderer,
): Promise<{ status: number; html: string; robots: string | null }> {
  const pathname = stripTrailingSlash(rawPath);
  const kind = classifyRoute(pathname);

  let html = template.replace(SEO_BLOCK, `<!--seo:start-->\n    ${buildHeadTags(pathname, kind)}\n    <!--seo:end-->`);

  if (kind === "public" && renderStatic) {
    try {
      const body = await renderStatic(pathname);
      if (body) html = html.replace(ROOT_DIV, `<div id="root">${body}</div>`);
    } catch (err: any) {
      // Static content is an enhancement; the app still loads without it.
      console.error("[SEO] static render failed:", err?.message || "unknown error");
    }
  }

  return {
    status: kind === "not_found" ? 404 : 200,
    html,
    robots: kind === "public" ? null : NOINDEX,
  };
}

/** Express handler used by both the dev (Vite) and production HTML fallbacks. */
export async function sendAppHtml(
  req: Request,
  res: Response,
  template: string,
  renderStatic?: StaticPageRenderer,
): Promise<void> {
  const { status, html, robots } = await renderAppHtml(template, req.path, renderStatic);
  if (robots) res.setHeader("X-Robots-Tag", robots);
  res.status(status).set({ "Content-Type": "text/html; charset=utf-8" }).end(html);
}

/**
 * Registers robots.txt, sitemap.xml, the www redirect, trailing-slash
 * redirects and noindex headers on API responses. Call before any static
 * file or HTML fallback handler.
 */
export function registerSeoRoutes(app: Express): void {
  // www.aryaai.in → https://aryaai.in (only reachable once www has a TLS certificate).
  app.use((req: Request, res: Response, next: NextFunction) => {
    const host = (req.headers.host || "").toLowerCase().split(":")[0];
    if (host === `www.${PREFERRED_HOST}`) {
      return res.redirect(301, `${SITE_ORIGIN}${req.originalUrl}`);
    }
    next();
  });

  // API responses are never search results.
  app.use("/api", (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("X-Robots-Tag", NOINDEX);
    next();
  });

  app.get("/robots.txt", (_req: Request, res: Response) => {
    res.type("text/plain; charset=utf-8").send(buildRobotsTxt());
  });

  app.get("/sitemap.xml", (_req: Request, res: Response) => {
    res.type("application/xml; charset=utf-8").send(buildSitemapXml());
  });

  // /pricing/ → /pricing (one address per page). Only for known app routes.
  app.use((req: Request, res: Response, next: NextFunction) => {
    if ((req.method === "GET" || req.method === "HEAD") && req.path.length > 1 && req.path.endsWith("/") && !req.path.startsWith("/api/")) {
      const clean = stripTrailingSlash(req.path);
      if (classifyRoute(clean) !== "not_found") {
        const query = req.originalUrl.slice(req.originalUrl.indexOf("?") >= 0 ? req.originalUrl.indexOf("?") : req.originalUrl.length);
        return res.redirect(301, `${clean}${query}`);
      }
    }
    next();
  });
}
