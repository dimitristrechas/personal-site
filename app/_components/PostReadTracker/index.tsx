"use client";

import { useEffect, useRef } from "react";
import { trackEvent } from "@/lib/analytics";

const MIN_VISIBLE_SECONDS = 30;

type Props = {
  slug: string;
  series?: string;
};

/** Render directly after the article: its position marks the end of the content. */
export default function PostReadTracker({ slug, series }: Props) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const end = endRef.current;
    if (!end) return;

    let reachedEnd = false;
    let visibleSeconds = 0;

    const observer = new IntersectionObserver(([entry]) => {
      // Also counts when a fast scroll or anchor jump skips past the marker.
      if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
        reachedEnd = true;
        observer.disconnect();
      }
    });
    observer.observe(end);

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") visibleSeconds += 1;
      if (!reachedEnd || visibleSeconds < MIN_VISIBLE_SECONDS) return;

      clearInterval(timer);
      trackEvent("post-read", { slug, series });
    }, 1000);

    return () => {
      observer.disconnect();
      clearInterval(timer);
    };
  }, [slug, series]);

  return <div ref={endRef} aria-hidden="true" />;
}
