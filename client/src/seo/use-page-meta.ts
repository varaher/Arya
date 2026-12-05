import { useEffect } from "react";
import {
  PUBLIC_PAGES,
  PRIVATE_PAGE_TITLE,
  NOT_FOUND_TITLE,
  DEFAULT_DESCRIPTION,
  classifyRoute,
  canonicalUrl,
} from "@shared/seo-pages";

function setMeta(selector: string, create: () => HTMLElement, attr: string, value: string | null) {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (value === null) {
    el?.remove();
    return;
  }
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

/**
 * Keeps the document title, description, canonical address and robots rule
 * in step with in-app navigation, using the same data the server uses for
 * the first page load.
 */
export function usePageMeta(location: string) {
  useEffect(() => {
    const pathname = location.length > 1 ? location.replace(/\/+$/, "") : location;
    const kind = classifyRoute(pathname);
    const page = kind === "public" ? PUBLIC_PAGES[pathname] : null;

    document.title = page ? page.title : kind === "not_found" ? NOT_FOUND_TITLE : PRIVATE_PAGE_TITLE;

    setMeta('meta[name="description"]', () => {
      const m = document.createElement("meta");
      m.setAttribute("name", "description");
      return m;
    }, "content", page ? page.description : DEFAULT_DESCRIPTION);

    setMeta('link[rel="canonical"]', () => {
      const l = document.createElement("link");
      l.setAttribute("rel", "canonical");
      return l;
    }, "href", page ? canonicalUrl(page.path) : null);

    setMeta('meta[name="robots"]', () => {
      const m = document.createElement("meta");
      m.setAttribute("name", "robots");
      return m;
    }, "content", page ? "index, follow" : "noindex, nofollow");
  }, [location]);
}
