/** Shown only when more pages exist. */
export default function LoadMoreButton({
  hasMore,
  loading,
  onLoadMore,
}: {
  hasMore: boolean;
  loading: boolean;
  onLoadMore?: () => Promise<void>;
}) {
  if (!hasMore) {
    return null;
  }
  return (
    <div className="more">
      <button type="button" className="btn btn--ghost" disabled={loading} onClick={() => void onLoadMore?.()}>
        {loading ? "Loading…" : "Show more"}
      </button>
    </div>
  );
}
