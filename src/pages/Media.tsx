import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, unwrap } from "@/api/client";
import { errorMessage } from "@/api/errors";
import { mediaQuery, uploadMedia, type MediaItem } from "@/api/media";
import { Loaded } from "@/components/ui";
import { useTitle } from "@/lib/hooks";
import { imgSrc } from "@/lib/images";
import { fmtSize } from "@/lib/utils";

type Msg = { ok?: string; error?: string };

export default function MediaPage() {
  useTitle("Media library");
  const q = useQuery(mediaQuery);
  return (
    <>
      <div className="a-head">
        <div>
          <h1>Media library</h1>
          <p>Every photo on the website. Upload here, then choose the photo when editing a product or a page section.</p>
        </div>
      </div>
      <Loaded q={q}>{(items) => <MediaLibrary items={items} />}</Loaded>
    </>
  );
}

function MediaLibrary({ items }: { items: MediaItem[] }) {
  const qc = useQueryClient();
  const [msg, setMsg] = useState<Msg>({});
  const [filter, setFilter] = useState<"all" | "upload" | "unused">("all");
  const [copied, setCopied] = useState("");
  const [pending, setPending] = useState(false);

  const work = async (fn: () => Promise<Msg>) => {
    setPending(true);
    try {
      setMsg(await fn());
    } catch (err) {
      setMsg({ error: errorMessage(err) });
    } finally {
      setPending(false);
      await qc.invalidateQueries({ queryKey: mediaQuery.queryKey });
    }
  };
  const upload = (files: FileList | null) => {
    if (!files?.length) return;
    void work(async () => {
      const res = await uploadMedia(files);
      return res.ok ? { ok: res.message } : { error: res.message };
    });
  };
  const remove = (m: MediaItem) => {
    if (!window.confirm(`Delete “${m.name}”? This cannot be undone.`)) return;
    void work(async () => ({ ok: (await unwrap(api.DELETE("/v1/admin/media/{id}", { params: { path: { id: m.id } } }))).message }));
  };
  const shown = items.filter((m) => (filter === "upload" ? m.kind === "upload" : filter === "unused" ? m.usedIn.length === 0 : true));

  return (
    <section className="a-card">
      <div className="a-toolbar">
        <label className="a-btn">
          {pending ? "Working…" : "Upload photos"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            hidden
            disabled={pending}
            onChange={(e) => {
              upload(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        <div className="a-seg" role="group" aria-label="Show">
          {(
            [
              ["all", `All ${items.length}`, "All photos"],
              ["upload", "Uploaded", "Uploaded by you"],
              ["unused", "Not used", "Not used anywhere"],
            ] as const
          ).map(([v, label, title]) => (
            <button key={v} type="button" aria-pressed={filter === v} title={title} onClick={() => setFilter(v)}>
              {label}
            </button>
          ))}
        </div>
        <span className="a-msg a-toolbar__hint">JPEG, PNG, WebP or AVIF, up to 8 MB each.</span>
      </div>
      {msg.ok && (
        <p className="a-note a-note--ok" style={{ margin: "12px 14px 0" }}>
          {msg.ok}
        </p>
      )}
      {msg.error && (
        <p className="a-note a-note--err" style={{ margin: "12px 14px 0" }}>
          {msg.error}
        </p>
      )}
      <div className="a-card__body">
        {shown.length === 0 ? (
          <p className="a-empty">No photos here.</p>
        ) : (
          <div className="a-media a-media--page">
            {shown.map((m) => (
              <figure className="a-media__card" key={m.id}>
                <a href={imgSrc(m.url)} target="_blank" rel="noopener" title="Open full size">
                  <img src={m.previewUrl || imgSrc(m.url)} alt={m.name} width={480} height={360} loading="lazy" />
                </a>
                <figcaption>
                  <strong title={m.name}>{m.name}</strong>
                  <span>
                    {fmtSize(m.size)} · {m.kind === "static" ? "Came with the site" : "Uploaded"}
                  </span>
                  <span title={m.usedIn.join("\n")}>
                    {m.usedIn.length ? `Used in: ${m.usedIn.slice(0, 2).join(", ")}${m.usedIn.length > 2 ? ` +${m.usedIn.length - 2}` : ""}` : "Not used"}
                  </span>
                  <div className="a-row-actions" style={{ justifyContent: "flex-start", marginTop: 6 }}>
                    <button
                      type="button"
                      className="a-btn a-btn--line a-btn--sm"
                      onClick={() => {
                        void navigator.clipboard?.writeText(m.url);
                        setCopied(m.url);
                      }}
                    >
                      {copied === m.url ? "Copied" : "Copy path"}
                    </button>
                    {m.kind === "upload" && (
                      <button
                        type="button"
                        className="a-btn a-btn--danger a-btn--sm"
                        disabled={pending || m.usedIn.length > 0}
                        title={m.usedIn.length ? "In use: replace it there first" : undefined}
                        onClick={() => remove(m)}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
