import { Suspense } from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setSessionUser } from "@/api/auth";
import { ApiError } from "@/api/client";
import ErrorBoundary from "@/components/ErrorBoundary";
import Loading from "@/components/Loading";
import { router } from "@/router";
import "./styles/tokens.css";
import "./styles/app.css";

const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => {
      // Session expired or revoked: forget the user, which shows the login page.
      if (error instanceof ApiError && error.status === 401) {
        setSessionUser(queryClient, null);
      }
    },
  }),
  defaultOptions: {
    queries: {
      // Records refresh on demand via the "Refresh records" button.
      refetchOnWindowFocus: false,
      // Retry network and server errors, but not 4xx responses such as 403.
      retry: (failureCount, error) =>
        !(error instanceof ApiError && error.status < 500) && failureCount < 2,
    },
  },
});

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element not found");
}

ReactDOM.createRoot(rootElement).render(
  <ErrorBoundary>
    <Suspense fallback={<Loading />}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </Suspense>
  </ErrorBoundary>,
);
