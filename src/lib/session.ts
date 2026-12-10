import { useQuery } from "@tanstack/react-query";
import { useOutletContext } from "react-router";
import { api, unwrap } from "@/api/client";

export type Me = { id: number; email: string; name: string; role: "admin" | "editor"; twoStep: boolean; recoveryCodesLeft: number };

export const meQuery = { queryKey: ["me"], queryFn: () => unwrap(api.GET("/v1/auth/me")), staleTime: 60_000 } as const;

export function useMeQuery() {
  return useQuery(meQuery);
}

/** The signed-in user, inside the panel (the layout only renders pages once it is known). */
export function useMe(): Me {
  return useOutletContext<{ me: Me }>().me;
}

/** The website's name and logo setting, for the admin header and sign-in page. */
export function useBrand() {
  const q = useQuery({
    queryKey: ["site-general"],
    queryFn: async () => {
      const site = (await unwrap(api.GET("/v1/site"))) as { general?: { brand?: string; logo?: string; logoImage?: string } };
      return site.general ?? {};
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
  const g = q.data ?? {};
  return { brand: g.brand || "Furtu", logo: g.logo || "mark", logoImage: g.logoImage || "" };
}

export const dashboardQuery = { queryKey: ["dashboard"], queryFn: () => unwrap(api.GET("/v1/admin/dashboard")) } as const;
