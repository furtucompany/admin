import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { api, unwrap } from "@/api/client";
import { Loaded } from "@/components/ui";
import { useAction, useNow, useTitle } from "@/lib/hooks";
import { env } from "@/env";
import { fmtDateTime, STATUS_LABEL, STATUSES, timeAgo, type EnquiryStatus } from "@/lib/format";
import { useMe } from "@/lib/session";

export default function EnquiriesPage() {
  useTitle("Enquiries");
  const me = useMe();
  const location = useLocation();
  const [sp, setSp] = useSearchParams();
  const s = sp.get("status") ?? "";
  const status = (STATUSES as string[]).includes(s) ? (s as EnquiryStatus) : null;
  const intent = sp.get("intent") ?? "";
  const q = (sp.get("q") ?? "").trim().slice(0, 100);
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const query = useQuery({
    queryKey: ["enquiries", { status, intent, q, page }],
    queryFn: () =>
      unwrap(
        api.GET("/v1/admin/enquiries", {
          params: { query: { ...(status ? { status } : {}), ...(intent ? { intent } : {}), ...(q ? { q } : {}), page: String(page) } },
        }),
      ),
    placeholderData: keepPreviousData,
  });
  const deleted = (location.state as { deleted?: boolean } | null)?.deleted;

  const href = (over: Record<string, string | number | null>) => {
    const params = new URLSearchParams();
    const merged = { status: status ?? "", intent, q, page: "", ...over };
    for (const [k, v] of Object.entries(merged)) if (v !== "" && v !== null && !(k === "page" && Number(v) === 1)) params.set(k, String(v));
    const str = params.toString();
    return `/enquiries${str ? `?${str}` : ""}`;
  };

  return (
    <>
      <div className="a-head">
        <div>
          <h1>Enquiries</h1>
          <p>Quote requests, sample requests and supplier applications from the website.</p>
        </div>
        <div className="a-head__actions">
          <a className="a-btn a-btn--line" href={`${env.apiUrl}/v1/admin/export/enquiries.csv`}>
            Export CSV
          </a>
        </div>
      </div>
      {deleted && (
        <p className="a-note a-note--ok" style={{ marginBottom: 14 }}>
          Enquiry deleted.
        </p>
      )}

      <Loaded q={query}>
        {(d) => (
          <>
            <nav className="a-tabs" aria-label="Status">
              <Link to={href({ status: null, page: 1 })} aria-current={!status}>
                All<em>{d.all}</em>
              </Link>
              {STATUSES.map((st) => (
                <Link key={st} to={href({ status: st, page: 1 })} aria-current={status === st}>
                  {STATUS_LABEL[st]}
                  <em>{d.counts[st] ?? 0}</em>
                </Link>
              ))}
            </nav>

            <section className="a-card">
              <form
                key={`${q}|${intent}`}
                className="a-toolbar"
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  const next = new URLSearchParams();
                  if (status) next.set("status", status);
                  const nq = String(fd.get("q") ?? "").trim();
                  const ni = String(fd.get("intent") ?? "");
                  if (nq) next.set("q", nq);
                  if (ni) next.set("intent", ni);
                  setSp(next);
                }}
              >
                <input className="a-input" type="search" name="q" defaultValue={q} placeholder="Search name, email, company, product…" aria-label="Search enquiries" />
                <select className="a-input" name="intent" defaultValue={intent} aria-label="Enquiry type" style={{ maxWidth: 300 }}>
                  <option value="">All enquiry types</option>
                  {d.intents.map((i) => (
                    <option key={i}>{i}</option>
                  ))}
                </select>
                <button className="a-btn a-btn--line" type="submit">
                  Filter
                </button>
                {(q || intent) && (
                  <Link className="a-linkbtn" to={href({ q: "", intent: "", page: 1 })}>
                    Clear
                  </Link>
                )}
              </form>

              <EnquiryTable key={JSON.stringify(d.items.map((r) => r.id))} rows={d.items} all={d.all} canDelete={me.role === "admin"} />

              {d.pages > 1 && (
                <div className="a-pager">
                  <span>
                    Page {d.page} of {d.pages} · {d.total} enquiries
                  </span>
                  <div>
                    {d.page > 1 && (
                      <Link className="a-btn a-btn--line a-btn--sm" to={href({ page: d.page - 1 })}>
                        ← Newer
                      </Link>
                    )}
                    {d.page < d.pages && (
                      <Link className="a-btn a-btn--line a-btn--sm" to={href({ page: d.page + 1 })}>
                        Older →
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </Loaded>
    </>
  );
}

type Row = { id: number; name: string; company: string; email: string; product: string; intent: string; quantity: string; country: string; status: EnquiryStatus; createdAt: string };

// The list with tick boxes; the bar above it changes the status of, or deletes, the ticked rows in one go.
function EnquiryTable({ rows, all, canDelete }: { rows: Row[]; all: number; canDelete: boolean }) {
  const [ticked, setTicked] = useState<Set<number>>(new Set());
  const [op, setOp] = useState("");
  const bulk = useAction((v: { op: EnquiryStatus | "delete"; ids: number[] }) => unwrap(api.POST("/v1/admin/enquiries/bulk", { body: v })), {
    invalidate: [["enquiries"], ["dashboard"], ["enquiry"]],
    onDone: () => {
      setTicked(new Set());
      setOp("");
    },
  });
  const now = useNow();
  const n = ticked.size;
  const allOn = n > 0 && n === rows.length;
  const flip = (id: number, on: boolean) =>
    setTicked((t) => {
      const next = new Set(t);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  return (
    <>
      <form
        className="a-bulk"
        hidden={n === 0}
        onSubmit={(e) => {
          e.preventDefault();
          if (!op) return;
          if (op === "delete" && !window.confirm(`Delete ${n} enquir${n === 1 ? "y" : "ies"} permanently?`)) return;
          bulk.run({ op: op as EnquiryStatus | "delete", ids: [...ticked] });
        }}
      >
        <strong>{n} selected</strong>
        <select className="a-input" name="op" value={op} onChange={(e) => setOp(e.target.value)} aria-label="Action for selected enquiries">
          <option value="">Choose an action…</option>
          <optgroup label="Set status">
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                Mark as {STATUS_LABEL[s].toLowerCase()}
              </option>
            ))}
          </optgroup>
          {canDelete && <option value="delete">Delete</option>}
        </select>
        <button className="a-btn a-btn--line a-btn--sm" type="submit" disabled={!op || bulk.pending}>
          {bulk.pending ? "Applying…" : "Apply"}
        </button>
        {bulk.error && <span className="a-msg a-msg--err">{bulk.error}</span>}
      </form>
      {bulk.ok && n === 0 && (
        <p className="a-note a-note--ok" style={{ margin: "12px 14px 0" }}>
          {bulk.ok}
        </p>
      )}
      {rows.length === 0 ? (
        <p className="a-empty">{all === 0 ? "No enquiries yet. They will appear here when buyers send the quote form." : "No enquiries match these filters."}</p>
      ) : (
        <div className="a-table-wrap">
          <table className="a-table a-table--cards">
            <thead>
              <tr>
                <th className="a-tick">
                  <input
                    type="checkbox"
                    aria-label="Select all on this page"
                    checked={allOn}
                    ref={(el) => {
                      if (el) el.indeterminate = n > 0 && !allOn;
                    }}
                    onChange={(e) => setTicked(e.target.checked ? new Set(rows.map((r) => r.id)) : new Set())}
                  />
                </th>
                <th>From</th>
                <th>Interest</th>
                <th className="a-hide-sm">Quantity</th>
                <th className="a-hide-sm">Country</th>
                <th>Status</th>
                <th className="a-right">Received</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="a-tick m-lead">
                    <label className="a-tick__hit">
                      <input type="checkbox" checked={ticked.has(r.id)} onChange={(e) => flip(r.id, e.target.checked)} aria-label={`Select enquiry from ${r.name}`} />
                    </label>
                  </td>
                  <td className="m-main">
                    <Link className="a-row-link" to={`/enquiries/${r.id}`}>
                      <span className="a-strong">{r.name}</span>
                      <span className="a-sub">{[r.company, r.email].filter(Boolean).join(" · ")}</span>
                    </Link>
                  </td>
                  <td className="m-sub">
                    {r.product ? (
                      <>
                        {r.product}
                        <span className="a-sub">{r.intent}</span>
                      </>
                    ) : (
                      r.intent
                    )}
                  </td>
                  <td className="a-hide-sm">{r.quantity || "—"}</td>
                  <td className="a-hide-sm">{r.country || "—"}</td>
                  <td className="m-side2">
                    <span className={`a-badge a-badge--${r.status}`}>{STATUS_LABEL[r.status]}</span>
                  </td>
                  <td className="a-right a-nowrap a-when m-side" title={fmtDateTime(r.createdAt)}>
                    {timeAgo(r.createdAt, now)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
