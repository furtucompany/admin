import { fmtDateTime } from "./format";

/** A row of the website-content list (GET /v1/admin/content/pages). */
export type PageRow = { key: string; title: string; sub: string; added: boolean; visible: boolean; hideable: boolean; anchor: string; updatedAt: string | null };

export const rowHref = (r: PageRow) => (r.added ? `/pages/block/${r.key}` : `/pages/${r.key}`);
export const rowEdited = (r: PageRow) => (r.updatedAt ? `Edited ${fmtDateTime(r.updatedAt)}` : r.added ? "New" : "Original");
