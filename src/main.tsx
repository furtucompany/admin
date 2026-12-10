import "@fontsource-variable/inter";
import "./admin.css";
import "./index.css";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { createQueryClient } from "./api/query-client";
import { router } from "./router";

const queryClient = createQueryClient({
  onUnauthorized: () => {
    const { pathname, search } = router.state.location;
    if (pathname === "/login") return;
    queryClient.removeQueries({ queryKey: ["me"] });
    const back = pathname + search;
    void router.navigate(back === "/" ? "/login" : `/login?next=${encodeURIComponent(back)}`, { replace: true });
  },
});

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
