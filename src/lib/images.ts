import { env } from "@/env";

/**
 * Stored photo values are either a path shipped with the website (/images/...), served by
 * furtuweb, or an absolute address in the storage bucket. Both are shown from here.
 */
export function imgSrc(value: string) {
  return value.startsWith("/") ? `${env.webUrl}${value}` : value;
}
