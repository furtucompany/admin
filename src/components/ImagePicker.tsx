import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { errorMessage } from "@/api/errors";
import { mediaQuery, uploadMedia, type MediaItem } from "@/api/media";
import { imgSrc } from "@/lib/images";

// Choose a photo from the media library, or upload a new one into it.
export default function ImagePicker({ value, onChange, hint = "JPEG, PNG, WebP or AVIF, up to 8 MB." }: { value: string; onChange: (url: string) => void; hint?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const qc = useQueryClient();
  const [opened, setOpened] = useState(false);
  const media = useQuery({ ...mediaQuery, enabled: opened });
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const items = media.data ?? null;

  const open = () => {
    dialog.current?.showModal();
    setError("");
    setOpened(true);
    if (opened) void media.refetch();
  };
  const choose = (url: string) => {
    onChange(url);
    dialog.current?.close();
  };
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setError("");
    setUploading(true);
    try {
      const res = await uploadMedia(files);
      if (!res.ok) setError(res.message);
      if (res.items.length) {
        qc.setQueryData<MediaItem[]>(mediaQuery.queryKey, (all) => [...res.items, ...(all ?? [])]);
        void qc.invalidateQueries({ queryKey: mediaQuery.queryKey });
        // a single new photo is what the editor wanted: use it straight away
        if (res.items.length === 1 && res.ok) choose(res.items[0].url);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="a-image">
      <button type="button" className="a-image__preview" onClick={open} aria-label={value ? "Change photo" : "Choose photo"}>
        {value ? <img src={imgSrc(value)} alt="" width={280} height={210} loading="lazy" /> : <span>No photo</span>}
      </button>
      <div className="a-image__controls">
        <div className="a-row-actions" style={{ justifyContent: "flex-start" }}>
          <button type="button" className="a-btn a-btn--line a-btn--sm" onClick={open}>
            {value ? "Change photo" : "Choose photo"}
          </button>
          {value && (
            <button type="button" className="a-btn a-btn--line a-btn--sm" onClick={() => onChange("")}>
              Remove
            </button>
          )}
        </div>
        <small style={{ color: "var(--a-muted)", fontSize: 12 }}>{hint}</small>
      </div>

      <dialog className="a-dialog" ref={dialog} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div className="a-dialog__head">
          <h2>Media library</h2>
          <div className="a-row-actions">
            <label className={`a-btn a-btn--sm${uploading ? " is-busy" : ""}`}>
              {uploading ? "Uploading…" : "Upload new"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                multiple
                hidden
                disabled={uploading}
                onChange={(e) => {
                  void upload(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
            <button type="button" className="a-btn a-btn--line a-btn--sm" onClick={() => dialog.current?.close()}>
              Close
            </button>
          </div>
        </div>
        {(error || media.error) && (
          <p className="a-note a-note--err" style={{ margin: "12px 18px 0" }}>
            {error || errorMessage(media.error)}
          </p>
        )}
        <div className="a-dialog__body">
          {items === null ? (
            <p className="a-empty">Loading photos…</p>
          ) : items.length === 0 ? (
            <p className="a-empty">No photos yet. Upload the first one.</p>
          ) : (
            <div className="a-media">
              {items.map((m) => (
                <button type="button" key={m.id} className="a-media__item" aria-pressed={m.url === value} onClick={() => choose(m.url)} title={m.name}>
                  <img src={m.previewUrl || imgSrc(m.url)} alt={m.name} width={320} height={240} loading="lazy" />
                  <span>{m.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </dialog>
    </div>
  );
}
