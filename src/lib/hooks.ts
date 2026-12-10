import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { errorMessage, fieldErrors } from "@/api/errors";

/** Sets the browser tab title, as wako's metadata did ("Products · Furtu admin"). */
export function useTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · Furtu admin` : "Furtu admin";
  }, [title]);
}

/**
 * A save or other action against the API: pending state, the API's message on success,
 * and its error message and field errors on failure. Refreshes the given queries afterwards.
 */
export function useAction<V, R>(fn: (vars: V) => Promise<R>, opts: { invalidate?: QueryKey[]; onDone?: (result: R, vars: V) => void } = {}) {
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: fn,
    onSuccess: async (result, vars) => {
      await Promise.all((opts.invalidate ?? []).map((queryKey) => qc.invalidateQueries({ queryKey })));
      opts.onDone?.(result, vars);
    },
  });
  return {
    run: m.mutate,
    runAsync: m.mutateAsync,
    pending: m.isPending,
    data: m.data,
    ok: m.isSuccess ? messageOf(m.data) : undefined,
    error: m.isError ? errorMessage(m.error) : undefined,
    fields: fieldErrors(m.error),
    reset: m.reset,
  };
}

function messageOf(data: unknown): string | undefined {
  if (data && typeof data === "object" && "message" in data && typeof data.message === "string") return data.message;
  return undefined;
}

/** The time when the page was first shown, for "5 min ago" labels (render stays pure). */
export function useNow() {
  const [now] = useState(() => Date.now());
  return now;
}

/** Reads a form's fields as strings. */
export function formValues(form: HTMLFormElement): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of new FormData(form)) if (typeof v === "string") out[k] = v;
  return out;
}

