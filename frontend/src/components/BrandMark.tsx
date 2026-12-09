/** Product mark and wordmark for Hotel Operations Console. */
export default function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand${compact ? " brand--compact" : ""}`}>
      <span className="brand__mark" aria-hidden="true">
        H<span>o</span>
      </span>
      {!compact && (
        <span className="brand__words">
          <span className="brand__name">Hotel Operations</span>
          <span className="brand__product">Console</span>
        </span>
      )}
    </div>
  );
}
