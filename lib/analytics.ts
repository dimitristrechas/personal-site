type AnalyticsEvents = {
  "post-read": { slug: string; series?: string };
  "blog-search": { query: string; results: number };
};

declare global {
  interface Window {
    umami?: { track: (name: string, data?: Record<string, string | number | undefined>) => void };
  }
}

/** No-op when the Umami script is absent (development, ad blockers, not loaded yet). */
export function trackEvent<Name extends keyof AnalyticsEvents>(name: Name, data: AnalyticsEvents[Name]): void {
  window.umami?.track(name, data);
}
