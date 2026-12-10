import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { api, unwrap } from "@/api/client";
import { errorMessage } from "@/api/errors";
import { rowEdited, rowHref, type PageRow } from "@/lib/pages";

export type BlockKind = { type: string; title: string; description: string };
type Msg = { ok?: string; error?: string };
type LayoutResult = { ok: true; message: string; id?: string };


// The home page, top to bottom: reorder, show/hide, add, duplicate and delete sections.
// Moves and switches save straight away, like a phone's home screen.
export default function PageLayout({ fixed, initial, kinds }: { fixed: PageRow[]; initial: PageRow[]; kinds: BlockKind[] }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [rows, setRows] = useState(initial);
  const [seen, setSeen] = useState(initial);
  const [msg, setMsg] = useState<Msg>({});
  const [pending, setPending] = useState(false);
  const [after, setAfter] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  // fresh data from the API (after a save or a refetch) replaces the local copy
  if (seen !== initial && !pending) {
    setSeen(initial);
    setRows(initial);
  }

  const run = async (fn: () => Promise<LayoutResult>, undo?: PageRow[], then?: (res: LayoutResult) => void) => {
    setPending(true);
    try {
      const res = await fn();
      setMsg({ ok: res.message });
      then?.(res);
    } catch (err) {
      setMsg({ error: errorMessage(err) });
      if (undo) setRows(undo);
    } finally {
      setPending(false);
      void qc.invalidateQueries({ queryKey: ["content-pages"] });
    }
  };

  const move = (i: number, d: -1 | 1) => {
    const next = [...rows];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    const before = rows;
    setRows(next);
    void run(() => unwrap(api.PUT("/v1/admin/content/layout", { body: { order: next.map((r) => r.key) } })), before);
  };

  const toggle = (i: number) => {
    const before = rows;
    const r = rows[i];
    setRows(rows.map((x, j) => (j === i ? { ...x, visible: !x.visible } : x)));
    void run(() => unwrap(api.POST("/v1/admin/content/visibility", { body: { key: r.added ? `block:${r.key}` : r.key, visible: !r.visible } })), before);
  };

  const remove = (i: number) => {
    const r = rows[i];
    if (!window.confirm(`Delete "${r.title}"? Its text and settings will be removed. Photos stay in the media library.`)) return;
    const before = rows;
    setRows(rows.filter((_, j) => j !== i));
    void run(() => unwrap(api.DELETE("/v1/admin/content/blocks/{id}", { params: { path: { id: r.key } } })), before);
  };

  const duplicate = (i: number) => {
    const r = rows[i];
    void run(
      () => unwrap(api.POST("/v1/admin/content/blocks/{id}/duplicate", { params: { path: { id: r.key } } })),
      undefined,
      (res) => {
        if (!res.id) return;
        const copy: PageRow = { ...r, key: res.id, title: `${r.title} (copy)`, visible: false, updatedAt: new Date().toISOString() };
        setRows((all) => {
          const at = all.findIndex((x) => x.key === r.key) + 1;
          return [...all.slice(0, at), copy, ...all.slice(at)];
        });
      },
    );
  };

  const add = (type: string) =>
    void run(
      () => unwrap(api.POST("/v1/admin/content/blocks", { body: after ? { type, after } : { type } })),
      undefined,
      (res) => {
        dialog.current?.close();
        if (res.id) void navigate(`/pages/block/${res.id}`);
      },
    );

  const restoreOrder = () => {
    if (!window.confirm("Put the built-in sections back in their original order? Sections you added move to just before Contact.")) return;
    void run(() => unwrap(api.POST("/v1/admin/content/layout/reset")));
  };

  return (
    <section className="a-card">
      <div className="a-card__head a-card__head--row">
        <div>
          <h2>Home page, top to bottom</h2>
          <p>Use the arrows to move a section and the switch to show or hide it. Changes go live straight away.</p>
        </div>
        <button type="button" className="a-btn" onClick={() => dialog.current?.showModal()}>
          + Add section
        </button>
      </div>

      <ol className="a-layout">
        {fixed.map((r) => (
          <li key={r.key} className="a-layout__row a-layout__row--fixed">
            <span className="a-layout__n" aria-hidden="true">
              ·
            </span>
            <span className="a-layout__tools" />
            <Link className="a-layout__main" to={rowHref(r)}>
              <span className="a-strong">{r.title}</span>
              <span className="a-sub">{r.sub}</span>
            </Link>
            <span className="a-layout__state">
              {r.hideable ? <span className={`a-badge ${r.visible ? "a-badge--won" : "a-badge--off"}`}>{r.visible ? "Showing" : "Off"}</span> : <span className="a-sub">Always on top</span>}
            </span>
            <span className="a-layout__edited a-sub a-hide-sm">{rowEdited(r)}</span>
            <span className="a-layout__actions">
              <Link className="a-btn a-btn--line a-btn--sm" to={rowHref(r)}>
                Edit
              </Link>
            </span>
          </li>
        ))}
        {rows.map((r, i) => (
          <li key={r.key} className={`a-layout__row${r.visible ? "" : " is-off"}`}>
            <span className="a-layout__n">{i + 1}</span>
            <span className="a-layout__tools">
              <button type="button" className="a-icon" aria-label={`Move ${r.title} up`} disabled={pending || i === 0} onClick={() => move(i, -1)}>
                ↑
              </button>
              <button type="button" className="a-icon" aria-label={`Move ${r.title} down`} disabled={pending || i === rows.length - 1} onClick={() => move(i, 1)}>
                ↓
              </button>
            </span>
            <Link className="a-layout__main" to={rowHref(r)}>
              <span className="a-strong">
                {r.title} {r.added && <span className="a-badge a-badge--import">Added</span>}
              </span>
              <span className="a-sub">{r.sub}</span>
            </Link>
            <span className="a-layout__state">
              {r.hideable ? (
                <label className="a-switch">
                  <input type="checkbox" role="switch" checked={r.visible} disabled={pending} onChange={() => toggle(i)} aria-label={`Show ${r.title} on the website`} />
                  <span>{r.visible ? "Showing" : "Hidden"}</span>
                </label>
              ) : (
                <span className="a-sub">Always shown</span>
              )}
            </span>
            <span className="a-layout__edited a-sub a-hide-sm">{rowEdited(r)}</span>
            <span className="a-layout__actions">
              <Link className="a-btn a-btn--line a-btn--sm" to={rowHref(r)}>
                Edit
              </Link>
              {r.added && (
                <>
                  <button type="button" className="a-icon" title="Duplicate" aria-label={`Duplicate ${r.title}`} disabled={pending} onClick={() => duplicate(i)}>
                    ⧉
                  </button>
                  <button type="button" className="a-icon a-icon--del" title="Delete" aria-label={`Delete ${r.title}`} disabled={pending} onClick={() => remove(i)}>
                    ✕
                  </button>
                </>
              )}
            </span>
          </li>
        ))}
      </ol>

      <div className="a-layout__foot">
        <span className={`a-msg${msg.error ? " a-msg--err" : msg.ok ? " a-msg--ok" : ""}`} role="status">
          {pending ? "Saving…" : msg.error || msg.ok || "Built-in sections can be hidden; sections you added can also be duplicated or deleted."}
        </span>
        <button type="button" className="a-linkbtn" onClick={restoreOrder} disabled={pending}>
          Restore original order
        </button>
      </div>

      <dialog className="a-dialog a-dialog--narrow" ref={dialog} aria-labelledby="add-title" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div className="a-dialog__head">
          <h2 id="add-title">Add a section</h2>
          <button type="button" className="a-icon" aria-label="Close" onClick={() => dialog.current?.close()}>
            ✕
          </button>
        </div>
        <div className="a-dialog__body">
          <label className="a-field a-kinds__where">
            <span>Place it after</span>
            <select value={after} onChange={(e) => setAfter(e.target.value)}>
              <option value="">Just before Contact</option>
              {rows.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.title}
                </option>
              ))}
            </select>
          </label>
          <div className="a-kinds">
            {kinds.map((k) => (
              <button key={k.type} type="button" className="a-kind" disabled={pending} onClick={() => add(k.type)}>
                <span className={`a-kind__pic a-kind__pic--${k.type}`} aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <span className="a-strong">{k.title}</span>
                <span className="a-sub">{k.description}</span>
              </button>
            ))}
          </div>
          <p className="a-sub" style={{ marginTop: 14 }}>
            The new section opens for editing with sample text. It stays hidden from visitors until you tick “Show this section on the website”.
          </p>
        </div>
      </dialog>
    </section>
  );
}
