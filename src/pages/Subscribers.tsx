import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import { api, unwrap } from "@/api/client";
import { ConfirmButton, Loaded } from "@/components/ui";
import { useAction, useTitle } from "@/lib/hooks";
import { env } from "@/env";
import { fmtDate } from "@/lib/format";
import { useMe } from "@/lib/session";

type Sub = { id: number; email: string; source: string; createdAt: string; unsubscribedAt: string | null };

export default function SubscribersPage() {
  useTitle("Subscribers");
  const [sp, setSp] = useSearchParams();
  const q = (sp.get("q") ?? "").trim().slice(0, 100);
  const query = useQuery({
    queryKey: ["subscribers", q],
    queryFn: () => unwrap(api.GET("/v1/admin/subscribers", { params: { query: q ? { q } : {} } })),
    placeholderData: keepPreviousData,
  });

  return (
    <Loaded q={query} title="Subscribers">
      {(d) => (
        <>
          <div className="a-head">
            <div>
              <h1>Subscribers</h1>
              <p>
                {d.active} people get market updates{d.unsubscribed ? `, ${d.unsubscribed} unsubscribed` : ""}. Export the list to send a campaign from your email tool.
              </p>
            </div>
            <div className="a-head__actions">
              <a className="a-btn a-btn--line" href={`${env.apiUrl}/v1/admin/export/subscribers.csv`}>
                Export CSV
              </a>
            </div>
          </div>
          <section className="a-card">
            <form
              key={q}
              className="a-toolbar"
              onSubmit={(e) => {
                e.preventDefault();
                const v = String(new FormData(e.currentTarget).get("q") ?? "").trim();
                setSp(v ? { q: v } : {});
              }}
            >
              <input className="a-input" type="search" name="q" defaultValue={q} placeholder="Search email" aria-label="Search subscribers" />
              <button className="a-btn a-btn--line" type="submit">
                Search
              </button>
              {q && (
                <Link className="a-linkbtn" to="/subscribers">
                  Clear
                </Link>
              )}
            </form>
            {d.items.length === 0 ? (
              <p className="a-empty">{q ? "No subscribers match." : "No subscribers yet. People sign up from the website footer."}</p>
            ) : (
              <div className="a-table-wrap">
                <table className="a-table a-table--cards">
                  <thead>
                    <tr>
                      <th>Email</th>
                      <th>Source</th>
                      <th>Subscribed</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {d.items.map((r) => (
                      <SubscriberRow key={r.id} r={r} />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </Loaded>
  );
}

function SubscriberRow({ r }: { r: Sub }) {
  const me = useMe();
  const opts = { invalidate: [["subscribers"], ["dashboard"]] };
  const toggle = useAction(() => unwrap(api.POST("/v1/admin/subscribers/{id}/toggle", { params: { path: { id: r.id } } })), opts);
  const del = useAction(() => unwrap(api.DELETE("/v1/admin/subscribers/{id}", { params: { path: { id: r.id } } })), opts);
  return (
    <tr>
      <td className="a-strong m-main">{r.email}</td>
      <td className="a-hide-sm">{r.source}</td>
      <td className="a-nowrap a-when m-sub">{fmtDate(r.createdAt)}</td>
      <td className="m-side">{r.unsubscribedAt ? <span className="a-badge a-badge--off">Unsubscribed {fmtDate(r.unsubscribedAt)}</span> : <span className="a-badge a-badge--won">Active</span>}</td>
      <td className="m-foot">
        <div className="a-row-actions">
          <button type="button" className="a-btn a-btn--line a-btn--sm" disabled={toggle.pending} onClick={() => toggle.run(undefined)}>
            {toggle.pending ? "…" : r.unsubscribedAt ? "Resubscribe" : "Unsubscribe"}
          </button>
          {me.role === "admin" && (
            <ConfirmButton message={`Delete ${r.email}?`} onConfirm={() => del.run(undefined)} pending={del.pending}>
              Delete
            </ConfirmButton>
          )}
          {(toggle.error || del.error) && <span className="a-msg a-msg--err">{toggle.error || del.error}</span>}
        </div>
      </td>
    </tr>
  );
}
