// ─────────────────────────────────────────────────────────────────────────────
//  Search & sharing metadata for every route the web app knows about.
//
//  Used by the server (initial HTML <head>, robots.txt, sitemap.xml, 404s)
//  and by the client (document title / canonical on in-app navigation), so
//  both always describe a page the same way.
//
//  Only PUBLIC_PAGES are indexable and listed in the sitemap. Every other
//  known app screen is served normally but marked noindex. Anything that is
//  not a known route gets a real 404.
// ─────────────────────────────────────────────────────────────────────────────

export const SITE_ORIGIN = "https://aryaai.in";
export const SITE_NAME = "ARYA";
export const PUBLISHER = "VARAH Group";
export const OG_IMAGE_PATH = "/opengraph.jpg";

export interface PublicPageMeta {
  path: string;
  title: string;
  description: string;
}

export const PUBLIC_PAGES: Record<string, PublicPageMeta> = {
  "/": {
    path: "/",
    title: "ARYA — Your Personal Thinking & Growth Assistant",
    description:
      "ARYA helps you think clearly, set goals, stay disciplined and reflect daily. Talk it through by text or voice, in English and Indian languages.",
  },
  "/pricing": {
    path: "/pricing",
    title: "Pricing — ARYA Free, Core, Pro and Elite Plans",
    description:
      "Compare ARYA plans: Free, Core (₹249/month), Pro (₹499/month) and Elite (₹999/month). Annual billing in India includes 2 months free.",
  },
  "/privacy": {
    path: "/privacy",
    title: "Privacy & Your Data — ARYA",
    description:
      "How ARYA by VARAH Group collects, uses, protects and deletes your data, and your rights under India's Digital Personal Data Protection Act 2023.",
  },
  "/terms": {
    path: "/terms",
    title: "Terms and Conditions — ARYA",
    description:
      "The terms for using ARYA by VARAH Group: accounts and eligibility, acceptable use, subscription plans and payments, your content, and dispute resolution.",
  },
};

// Known app screens that work for signed-in users or admins. They load
// normally (so direct links keep working) but are never indexed.
const PRIVATE_EXACT_ROUTES = new Set([
  "/admin/login",
  "/my-goals",
  "/dashboard",
  "/orchestrator",
  "/knowledge",
  "/ermate",
  "/erprana",
  "/learning",
  "/neural-link",
  "/api",
  "/developers",
  "/users",
  "/my-arya",
  "/community",
  "/privacy-control",
  "/vedic-lens",
  "/niti",
  "/review",
  "/prana",
  "/drishya",
  "/language",
  "/language-demo",
  "/language-roadmap",
]);

// Parameterised private routes (shared reflections etc.).
const PRIVATE_PATTERNS: RegExp[] = [/^\/reflection\/[^/]+$/];

export type RouteKind = "public" | "private" | "not_found";

export function classifyRoute(pathname: string): RouteKind {
  if (PUBLIC_PAGES[pathname]) return "public";
  if (PRIVATE_EXACT_ROUTES.has(pathname)) return "private";
  if (PRIVATE_PATTERNS.some((re) => re.test(pathname))) return "private";
  return "not_found";
}

export const PRIVATE_PAGE_TITLE = "ARYA";
export const NOT_FOUND_TITLE = "Page not found — ARYA";
export const DEFAULT_DESCRIPTION = PUBLIC_PAGES["/"].description;

export function canonicalUrl(path: string): string {
  return path === "/" ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`;
}
