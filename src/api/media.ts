import { api, unwrap } from "./client";

export type MediaItem = { id: number; url: string; previewUrl: string; name: string; size: number; kind: "upload" | "static"; usedIn: string[] };
export type UploadResult = { ok: boolean; message: string; items: MediaItem[]; failed: string[] };

export const mediaQuery = { queryKey: ["media"], queryFn: () => unwrap(api.GET("/v1/admin/media")) as Promise<MediaItem[]> } as const;

/**
 * Uploads photos into the media library (multipart field `files`, up to 12, 8 MB each).
 * `ok` is false when some files failed; the others are still added and returned in `items`.
 */
export function uploadMedia(files: FileList | File[]): Promise<UploadResult> {
  const fd = new FormData();
  for (const f of Array.from(files)) fd.append("files", f);
  return unwrap(api.POST("/v1/admin/media", { body: {} as never, bodySerializer: () => fd })) as Promise<UploadResult>;
}

