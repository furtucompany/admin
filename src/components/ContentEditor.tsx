import { useEffect, useState } from 'react';
import { useBlocker } from 'react-router';
import { api, unwrap } from '@/api/client';
import { blank, type Field, type LinkGroup, type Obj } from '@/lib/fields';
import ImagePicker from './ImagePicker';
import { useAction } from '@/lib/hooks';

/** What is being edited: a built-in section (by key) or an added block (by id). */
export type EditTarget = { kind: 'section'; key: string } | { kind: 'block'; id: string };
type SaveResult = { ok: true; message: string; data: Obj };

const SIMPLE = ['text', 'textarea', 'toggle', 'select', 'image', 'link'];
const move = <T,>(all: T[], i: number, d: -1 | 1) => {
  const n = [...all];
  [n[i], n[i + d]] = [n[i + d], n[i]];
  return n;
};

function Tools({ i, count, onMove, onRemove, what }: { i: number; count: number; onMove: (d: -1 | 1) => void; onRemove: () => void; what: string }) {
  return (
    <div className="a-rowed__tools">
      <button type="button" className="a-icon" aria-label={`Move ${what} up`} disabled={i === 0} onClick={() => onMove(-1)}>↑</button>
      <button type="button" className="a-icon" aria-label={`Move ${what} down`} disabled={i === count - 1} onClick={() => onMove(1)}>↓</button>
      <button type="button" className="a-icon a-icon--del" aria-label={`Remove ${what}`} onClick={onRemove}>✕</button>
    </div>
  );
}

function LinkField({ value, onChange, links, label }: { value: string; onChange: (v: string) => void; links: LinkGroup[]; label: string }) {
  const preset = value === '' || links.some((g) => g.options.some((o) => o.value === value));
  const [custom, setCustom] = useState(!preset);
  const showCustom = custom || !preset;
  return (
    <>
      <select
        aria-label={label}
        value={showCustom ? '__custom' : value}
        onChange={(e) => {
          const v = e.target.value;
          setCustom(v === '__custom');
          if (v !== '__custom') onChange(v);
        }}
      >
        <option value="">No link</option>
        {links.map((g) => (
          <optgroup key={g.label} label={g.label}>
            {g.options.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </optgroup>
        ))}
        <option value="__custom">Another address…</option>
      </select>
      {showCustom && <input type="text" aria-label={`${label}: address`} value={value} placeholder="https://… or /products/…" onChange={(e) => onChange(e.target.value)} />}
    </>
  );
}

function Control({ field, value, onChange, links }: { field: Field; value: unknown; onChange: (v: unknown) => void; links: LinkGroup[] }) {
  switch (field.type) {
    case 'text':
      return <input type="text" aria-label={field.label} value={String(value ?? '')} maxLength={field.max ?? 300} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />;
    case 'textarea':
      return <textarea aria-label={field.label} rows={field.rows ?? 3} value={String(value ?? '')} maxLength={field.max ?? 3000} onChange={(e) => onChange(e.target.value)} />;
    case 'select':
      return (
        <select aria-label={field.label} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)}>
          {field.options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      );
    case 'link':
      return <LinkField label={field.label} value={String(value ?? '')} onChange={onChange} links={links} />;
    case 'image':
      return <ImagePicker value={String(value ?? '')} onChange={onChange} />;
    default:
      return null;
  }
}

function FieldView({ field, value, onChange, links, top }: { field: Field; value: unknown; onChange: (v: unknown) => void; links: LinkGroup[]; top?: boolean }) {
  if (field.type === 'toggle') {
    return (
      <div className="a-field a-field--full">
        <label className="a-check">
          <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
          {field.label}
        </label>
        {field.hint && <small>{field.hint}</small>}
      </div>
    );
  }

  if (field.type === 'group') {
    const v = (value ?? {}) as Obj;
    const body = (
      <div className="a-form a-form--2">
        {field.fields.map((f) => (
          <FieldView key={f.key} field={f} value={v[f.key]} links={links} onChange={(x) => onChange({ ...v, [f.key]: x })} />
        ))}
      </div>
    );
    if (top) return body;
    return (
      <fieldset className="a-group a-field--full">
        <legend>{field.label}</legend>
        {field.hint && <p className="a-group__hint">{field.hint}</p>}
        {body}
      </fieldset>
    );
  }

  if (field.type === 'strings') {
    const rows = (Array.isArray(value) ? value : []) as string[];
    const what = field.itemLabel ?? 'line';
    return (
      <div className="a-field a-field--full">
        {!top && <span>{field.label}</span>}
        <div className="a-rows">
          {rows.map((r, i) => (
            <div className="a-rowed" key={i} style={{ gridTemplateColumns: '1fr auto' }}>
              <input aria-label={`${field.label} ${i + 1}`} value={r} maxLength={300} onChange={(e) => onChange(rows.map((x, j) => (j === i ? e.target.value : x)))} />
              <Tools i={i} count={rows.length} what={what} onMove={(d) => onChange(move(rows, i, d))} onRemove={() => onChange(rows.filter((_, j) => j !== i))} />
            </div>
          ))}
        </div>
        {rows.length < (field.max ?? 40) && (
          <button type="button" className="a-btn a-btn--line a-btn--sm a-add" onClick={() => onChange([...rows, ''])}>
            + Add {what}
          </button>
        )}
        {field.hint && <small>{field.hint}</small>}
      </div>
    );
  }

  if (field.type === 'list') {
    const rows = (Array.isArray(value) ? value : []) as Obj[];
    const what = field.itemLabel ?? 'item';
    const setRow = (i: number, k: string, x: unknown) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: x } : r)));
    // short rows of plain boxes sit on one line; anything richer gets a fold-out card
    const inline = field.fields.length <= 3 && field.fields.every((f) => f.type === 'text' || f.type === 'link' || f.type === 'select');
    return (
      <div className="a-field a-field--full">
        {!top && <span>{field.label}</span>}
        {field.hint && <small>{field.hint}</small>}
        <div className="a-rows">
          {rows.length === 0 && <p className="a-group__hint">Nothing here yet.</p>}
          {rows.map((r, i) =>
            inline ? (
              <div className="a-rowed a-rowed--fields" key={i} style={{ gridTemplateColumns: `repeat(${field.fields.length}, minmax(0, 1fr)) auto` }}>
                {field.fields.map((f) => (
                  <div className="a-cell" key={f.key}>
                    <span className={i === 0 ? 'a-cell__label' : 'a-cell__label m-only'}>{f.label}</span>
                    <Control field={{ ...f, label: `${f.label} (${what} ${i + 1})` }} value={r[f.key]} links={links} onChange={(x) => setRow(i, f.key, x)} />
                  </div>
                ))}
                <Tools i={i} count={rows.length} what={what} onMove={(d) => onChange(move(rows, i, d))} onRemove={() => onChange(rows.filter((_, j) => j !== i))} />
              </div>
            ) : (
              <details className="a-item" key={i}>
                <summary>
                  <span className="a-item__n">{i + 1}</span>
                  <span className="a-item__title">{String((field.titleKey && r[field.titleKey]) || `New ${what}`)}</span>
                  <Tools i={i} count={rows.length} what={what} onMove={(d) => onChange(move(rows, i, d))} onRemove={() => onChange(rows.filter((_, j) => j !== i))} />
                </summary>
                <div className="a-form a-form--2 a-item__body">
                  {field.fields.map((f) => (
                    <FieldView key={f.key} field={f} value={r[f.key]} links={links} onChange={(x) => setRow(i, f.key, x)} />
                  ))}
                </div>
              </details>
            ),
          )}
        </div>
        {rows.length < (field.max ?? 40) && (
          <button type="button" className="a-btn a-btn--line a-btn--sm a-add" onClick={() => onChange([...rows, blank(field.fields)])}>
            + Add {what}
          </button>
        )}
      </div>
    );
  }

  const wide = field.type === 'textarea' || field.type === 'image';
  return (
    <div className={`a-field${wide ? ' a-field--full' : ''}`}>
      <span>{field.label}</span>
      <Control field={field} value={value} onChange={onChange} links={links} />
      {field.hint && <small>{field.hint}</small>}
    </div>
  );
}

// Edits one section of the website. The form is built from the section's field list
// (from the API's content definitions), so new fields appear here without extra code.
export default function ContentEditor({
  target,
  fields,
  initial,
  links,
  customised,
  canReset = true,
}: {
  target: EditTarget;
  fields: Field[];
  initial: Obj;
  links: LinkGroup[];
  customised: boolean;
  /** built-in sections can go back to their original content */
  canReset?: boolean;
}) {
  const [value, setValue] = useState<Obj>(initial);
  const [dirty, setDirty] = useState(false);
  const [edited, setEdited] = useState(customised);
  const invalidate = [['content-pages'], ['content-item'], ['media']];

  const done = (res: SaveResult, isEdited: boolean) => {
    setValue(res.data);
    setDirty(false);
    setEdited(isEdited);
  };
  const save = useAction(
    (data: Obj): Promise<SaveResult> =>
      target.kind === 'section'
        ? unwrap(api.PUT('/v1/admin/content/sections/{key}', { params: { path: { key: target.key } }, body: { data } }))
        : unwrap(api.PUT('/v1/admin/content/blocks/{id}', { params: { path: { id: target.id } }, body: { data } })),
    { invalidate, onDone: (res) => done(res, true) },
  );
  const restore = useAction(
    (key: string): Promise<SaveResult> => unwrap(api.POST('/v1/admin/content/sections/{key}/reset', { params: { path: { key } } })),
    { invalidate, onDone: (res) => done(res, false) },
  );
  const pending = save.pending || restore.pending;
  const okMsg = restore.ok ?? save.ok;
  const errMsg = save.error ?? restore.error;

  // warn before leaving with unsaved changes: closing the tab, and moving to another admin page
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (window.confirm('You have unsaved changes. Leave this page and lose them?')) blocker.proceed();
    else blocker.reset();
  }, [blocker]);

  const set = (k: string, v: unknown) => {
    setValue((all) => ({ ...all, [k]: v }));
    setDirty(true);
    save.reset();
    restore.reset();
  };
  const reset = () => {
    if (target.kind !== 'section') return;
    if (!window.confirm('Put this section back to the original text and photos? Your changes to it will be lost.')) return;
    restore.run(target.key);
  };

  // plain boxes share one card; each group or list gets its own
  const cards: { title?: string; hint?: string; fields: Field[] }[] = [];
  for (const f of fields) {
    if (SIMPLE.includes(f.type)) {
      const last = cards[cards.length - 1];
      if (last && !last.title) last.fields.push(f);
      else cards.push({ fields: [f] });
    } else cards.push({ title: f.label, hint: f.hint, fields: [f] });
  }

  return (
    <form
      className="a-stack a-editor"
      onSubmit={(e) => {
        e.preventDefault();
        save.run(value);
      }}
    >
      {cards.map((card, i) => (
        <section className="a-card" key={i}>
          {card.title && (
            <div className="a-card__head">
              <h2>{card.title}</h2>
              {card.fields[0].type !== 'list' && card.hint && <p>{card.hint}</p>}
            </div>
          )}
          <div className="a-card__body">
            {card.title ? (
              <FieldView field={card.fields[0]} value={value[card.fields[0].key]} links={links} onChange={(v) => set(card.fields[0].key, v)} top />
            ) : (
              <div className="a-form a-form--2">
                {card.fields.map((f) => (
                  <FieldView key={f.key} field={f} value={value[f.key]} links={links} onChange={(v) => set(f.key, v)} />
                ))}
              </div>
            )}
          </div>
        </section>
      ))}
      <div className="a-savebar">
        <button className="a-btn" type="submit" disabled={pending || !dirty}>
          {pending ? 'Saving…' : 'Save and publish'}
        </button>
        {dirty && !errMsg && <span className="a-msg" style={{ color: 'var(--a-muted)' }}>Unsaved changes</span>}
        {okMsg && !dirty && <span className="a-msg a-msg--ok">{okMsg}</span>}
        {errMsg && <span className="a-msg a-msg--err">{errMsg}</span>}
        {canReset && target.kind === 'section' && edited && (
          <button type="button" className="a-linkbtn a-savebar__reset" onClick={reset} disabled={pending}>
            Restore original
          </button>
        )}
      </div>
    </form>
  );
}
