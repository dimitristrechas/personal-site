import { type HTMLElement, parse } from "node-html-parser";
import { getSiteHostname } from "@/lib/site";

const siteHostname = getSiteHostname();

const isExternalLink = (href: string): boolean => {
  if (!href.startsWith("http://") && !href.startsWith("https://")) return false;

  try {
    const { hostname } = new URL(href);
    return hostname !== siteHostname && !hostname.endsWith(`.${siteHostname}`);
  } catch {
    return true;
  }
};

const ghostOrigin = (() => {
  try {
    return process.env.GHOST_URL ? new URL(process.env.GHOST_URL).origin : null;
  } catch {
    return null;
  }
})();

const INTERNAL_PATH_PREFIXES = ["/blog", "/about", "/contact", "/series"];

const isInternalSitePath = (pathname: string): boolean =>
  pathname === "/" || INTERNAL_PATH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

/** Umami's tracker reads these attributes on click, so no client code is needed. */
const trackOutboundClick = (link: HTMLElement, href: string, from: string): void => {
  link.setAttribute("data-umami-event", "outbound-click");
  link.setAttribute(
    "data-umami-event-host",
    href.startsWith("mailto:") ? "email" : new URL(href).hostname.replace(/^www\./, ""),
  );
  link.setAttribute("data-umami-event-from", from);
};

/** `path` is the site route the HTML is rendered on, reported with outbound clicks. */
export function processGhostHtml(html: string, path: string): string {
  try {
    const root = parse(html);
    const links = root.querySelectorAll("a");

    for (const link of links) {
      const href = link.getAttribute("href");
      if (!href || href.startsWith("tel:")) continue;

      if (href.startsWith("mailto:")) {
        trackOutboundClick(link, href, path);
        continue;
      }

      // Ghost absolutizes relative /blog/{slug} links to its own origin on
      // save; point them back at the site so they don't 404 on Ghost itself.
      // The same applies to the homepage (/) and other site routes. Other
      // Ghost-origin links and image/content URLs are intentionally left untouched.
      if (ghostOrigin && href.startsWith("http")) {
        try {
          const url = new URL(href);
          if (url.origin === ghostOrigin && isInternalSitePath(url.pathname)) {
            link.setAttribute("href", `${url.pathname}${url.search}${url.hash}`);
            continue;
          }
          // Ghost's outbound link tagging appends `?ref=<site host>`; posts
          // authored on a local Ghost carry `ref=localhost` into prod.
          if (url.searchParams.get("ref") === "localhost") {
            url.searchParams.delete("ref");
            link.setAttribute("href", url.toString());
          }
        } catch {
          // keep original href
        }
      }

      if (isExternalLink(href)) {
        const existingRel = link.getAttribute("rel");
        if (URL.canParse(href)) trackOutboundClick(link, href, path);
        link.setAttribute("target", "_blank");
        link.setAttribute("rel", existingRel ? `${existingRel} noopener noreferrer` : "noopener noreferrer");

        const currentHtml = link.innerHTML;
        link.innerHTML = `${currentHtml} <span>↗</span><span class="sr-only"> (opens in new tab)</span>`;
      }
    }

    return root.toString();
  } catch (error) {
    console.error("Error processing Ghost HTML:", error);
    return html;
  }
}
