"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PostCard from "@/app/_components/PostCard";
import { trackEvent } from "@/lib/analytics";
import type { Post } from "@/types/post";
import { createSearchMatcher, pluralize } from "@/utils/helpers";

const SEARCH_SETTLE_MS = 1000;
const MAX_TRACKED_QUERY_LENGTH = 100;
const EMAIL_LIKE = /\S@\S/;

type Props = {
  posts: Post[];
};

export default function BlogSearch({ posts }: Props) {
  const [searchQuery, setSearchQuery] = useState("");

  const displayedPosts = useMemo(() => posts.filter(createSearchMatcher(searchQuery)), [posts, searchQuery]);

  const lastTrackedQuery = useRef("");
  const resultCount = displayedPosts.length;

  const trackSearch = useCallback(() => {
    const query = searchQuery.trim().toLowerCase().slice(0, MAX_TRACKED_QUERY_LENGTH);
    if (query.length < 2 || query === lastTrackedQuery.current || EMAIL_LIKE.test(searchQuery)) return;

    lastTrackedQuery.current = query;
    trackEvent("blog-search", { query, results: resultCount });
  }, [searchQuery, resultCount]);

  useEffect(() => {
    const timer = setTimeout(trackSearch, SEARCH_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [trackSearch]);

  return (
    <>
      <search>
        <h1 className="mb-8 text-2xl font-bold">Blogposts</h1>
        <div className="flex flex-col">
          <label htmlFor="post-search" className="sr-only">
            Search posts
          </label>
          <input
            id="post-search"
            type="search"
            className="border-border mb-1 max-w-sm rounded border-2 p-1"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            // Opening a result before the timer fires would otherwise lose the search.
            onBlur={trackSearch}
          />
          <small>{`${pluralize(displayedPosts.length, "post")} found`}</small>
        </div>
      </search>
      <section>
        {displayedPosts.map((post, idx) => (
          <PostCard key={post.id} post={post} isLastPost={idx === displayedPosts.length - 1} />
        ))}
      </section>
    </>
  );
}
