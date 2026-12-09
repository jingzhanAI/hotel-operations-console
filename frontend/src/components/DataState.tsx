import type { ReactNode } from "react";
import { ApiError } from "../api/client";
import Sprig from "./Sprig";

function isForbidden(error: Error): boolean {
  return (error instanceof ApiError && error.status === 403) || /\b403\b|forbidden/i.test(error.message);
}

/**
 * Wraps a data region with honest states: an error (or no-access) message, a quiet
 * loading note, or an empty message. Real data is never replaced with samples.
 */
export default function DataState({
  loading,
  error,
  empty,
  emptyHint = "Try another date or filter.",
  children,
}: {
  loading: boolean;
  error?: Error;
  empty: boolean;
  emptyHint?: string;
  children: ReactNode;
}) {
  if (error) {
    const forbidden = isForbidden(error);
    return (
      <div className="state state--error" role="alert">
        <p className="state__title">
          {forbidden ? "You don't have access to this information" : "This section could not be loaded"}
        </p>
        <p>
          {forbidden
            ? "Your role does not include these records. Ask a manager if you need them."
            : "Refresh to try again. No sample data is shown in its place."}
        </p>
      </div>
    );
  }
  return (
    <>
      {loading && (
        <p className="updating" role="status">
          Updating…
        </p>
      )}
      {!loading && empty ? (
        <div className="state">
          <Sprig className="sprig--small" />
          <p className="state__title">No records for this view yet</p>
          <p>{emptyHint}</p>
        </div>
      ) : (
        children
      )}
    </>
  );
}
