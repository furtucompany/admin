import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { ApiError } from "./errors";

/**
 * One QueryClient for the app. Any 401 from any query or mutation means the session ended
 * (expired, signed out elsewhere, or the account was removed), so `onUnauthorized` sends
 * staff back to the sign-in page.
 */
export function createQueryClient({ onUnauthorized }: { onUnauthorized: () => void }): QueryClient {
  const handle = (err: unknown) => {
    if (err instanceof ApiError && err.isUnauthorized) onUnauthorized();
  };
  return new QueryClient({
    queryCache: new QueryCache({ onError: handle }),
    mutationCache: new MutationCache({ onError: handle }),
    defaultOptions: {
      queries: {
        staleTime: 10_000,
        // Retry only what can succeed on a second try: network blips and server errors.
        retry: (count, err) => count < 2 && err instanceof ApiError && (err.status === 0 || err.status >= 500),
      },
      mutations: { retry: false },
    },
  });
}
