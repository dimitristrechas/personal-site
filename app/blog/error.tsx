"use client";

export default function BlogError({ retry }: { retry: () => void }) {
  return (
    <section className="mb-16">
      <h1 className="mb-4 text-2xl font-bold">Unable to load this page</h1>
      <p className="text-muted-foreground mb-4" role="alert">
        The blog is temporarily unavailable. Please try again.
      </p>
      <button type="button" className="border-border rounded border-2 px-3 py-1" onClick={retry}>
        Try again
      </button>
    </section>
  );
}
