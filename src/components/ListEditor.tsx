import { useState } from "react";
import { api, unwrap } from "@/api/client";
import { useAction } from "@/lib/hooks";

type Value = string | boolean;
export type Row = Record<string, Value>;
export type Column = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "select" | "checkbox";
  options?: { value: string; label: string }[];
  placeholder?: string;
};

// Edit a short ordered list (add, remove, reorder) and save it in one go
export default function ListEditor({
  kind,
  columns,
  initialRows,
  newRow,
  template,
  addLabel = "+ Add row",
}: {
  kind: "origins" | "teaGrades" | "faqs";
  columns: Column[];
  initialRows: Row[];
  newRow: Row;
  template: string; // CSS grid-template-columns for the fields
  addLabel?: string;
}) {
  const [rows, setRows] = useState<Row[]>(initialRows);
  const [dirty, setDirty] = useState(false);
  const save = useAction((list: Row[]) => unwrap(api.PUT("/v1/admin/lists/{kind}", { params: { path: { kind } }, body: { rows: list } })), {
    invalidate: [["lists"]],
    onDone: () => setDirty(false),
  });

  const update = (fn: (r: Row[]) => Row[]) => {
    setRows(fn);
    setDirty(true);
    save.reset();
  };
  const set = (i: number, k: string, v: Value) => update((all) => all.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const move = (i: number, d: -1 | 1) =>
    update((all) => {
      const n = [...all];
      [n[i], n[i + d]] = [n[i + d], n[i]];
      return n;
    });

  return (
    <>
      <div className="a-card__body">
        <div className="a-rows">
          {rows.length === 0 && (
            <p className="a-empty" style={{ padding: 20 }}>
              Nothing here yet.
            </p>
          )}
          {rows.map((r, i) => (
            <div className="a-rowed a-rowed--list" key={i} style={{ gridTemplateColumns: `${template} auto` }}>
              {columns.map((c) => {
                const label = `${c.label} (row ${i + 1})`;
                if (c.type === "checkbox")
                  return (
                    <label key={c.key} className="a-check" style={{ fontSize: 13, paddingTop: 6 }}>
                      <input type="checkbox" checked={!!r[c.key]} onChange={(e) => set(i, c.key, e.target.checked)} />
                      {c.label}
                    </label>
                  );
                const control =
                  c.type === "textarea" ? (
                    <textarea aria-label={label} placeholder={c.placeholder ?? c.label} value={String(r[c.key] ?? "")} onChange={(e) => set(i, c.key, e.target.value)} />
                  ) : c.type === "select" ? (
                    <select aria-label={label} value={String(r[c.key] ?? "")} onChange={(e) => set(i, c.key, e.target.value)}>
                      {c.options?.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input aria-label={label} placeholder={c.placeholder ?? c.label} value={String(r[c.key] ?? "")} onChange={(e) => set(i, c.key, e.target.value)} />
                  );
                // the label only shows on phones, where the fields stack and placeholders disappear once filled
                return (
                  <div key={c.key} className="a-cell">
                    <span className="a-cell__label m-only" aria-hidden="true">
                      {c.label}
                    </span>
                    {control}
                  </div>
                );
              })}
              <div className="a-rowed__tools">
                <button type="button" className="a-icon" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                  ↑
                </button>
                <button type="button" className="a-icon" aria-label="Move down" disabled={i === rows.length - 1} onClick={() => move(i, 1)}>
                  ↓
                </button>
                <button type="button" className="a-icon a-icon--del" aria-label="Remove row" onClick={() => update((all) => all.filter((_, j) => j !== i))}>
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
        <button type="button" className="a-btn a-btn--line a-btn--sm" style={{ marginTop: 10 }} onClick={() => update((all) => [...all, { ...newRow }])}>
          {addLabel}
        </button>
      </div>
      <div className="a-sticky-save">
        <button type="button" className="a-btn" onClick={() => save.run(rows)} disabled={save.pending || !dirty}>
          {save.pending ? "Saving…" : "Save"}
        </button>
        {dirty && !save.error && (
          <span className="a-msg" style={{ color: "var(--a-muted)" }}>
            Unsaved changes
          </span>
        )}
        {save.ok && <span className="a-msg a-msg--ok">{save.ok}</span>}
        {save.error && <span className="a-msg a-msg--err">{save.error}</span>}
      </div>
    </>
  );
}
