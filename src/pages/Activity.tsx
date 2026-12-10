import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import { api, unwrap } from "@/api/client";
import { Loaded } from "@/components/ui";
import { useNow, useTitle } from "@/lib/hooks";
import { env } from "@/env";
import { fmtDateTime, timeAgo } from "@/lib/format";

export default function ActivityPage() {
  useTitle("Activity");
  const [sp] = useSearchParams();
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const q = useQuery({
    queryKey: ["activity", page],
    queryFn: () => unwrap(api.GET("/v1/admin/activity", { params: { query: { page: String(page) } } })),
    placeholderData: keepPreviousData,
  });
  const now = useNow();

  return (
    <>
      <div className="a-head">
        <div>
          <h1>Activity</h1>
          <p>Who changed what in the admin. Useful when several people edit the site.</p>
        </div>
        <div className="a-head__actions">
          <a className="a-btn a-btn--line" href={`${env.apiUrl}/v1/admin/export/backup.json`}>
            Download full backup
          </a>
        </div>
      </div>
      <section className="a-card">
        <Loaded q={q}>
          {(d) => (
            <>
              {d.items.length === 0 ? (
                <p className="a-empty">Nothing yet. Changes made in the admin will be listed here.</p>
              ) : (
                <div className="a-table-wrap">
                  <table className="a-table a-table--cards">
                    <thead>
                      <tr>
                        <th>What</th>
                        <th>Who</th>
                        <th className="a-right">When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.items.map((r) => (
                        <tr key={r.id}>
                          <td className="m-main">
                            <span className="a-strong">{r.action}</span>
                            {r.target && <span className="a-sub">{r.target}</span>}
                          </td>
                          <td className="a-when m-sub">{r.userEmail || "—"}</td>
                          <td className="a-right a-nowrap a-when m-side" title={fmtDateTime(r.createdAt)}>
                            {timeAgo(r.createdAt, now)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {d.pages > 1 && (
                <div className="a-pager">
                  <span>
                    Page {d.page} of {d.pages}
                  </span>
                  <div>
                    {d.page > 1 && (
                      <Link className="a-btn a-btn--line a-btn--sm" to={`/activity?page=${d.page - 1}`}>
                        ← Newer
                      </Link>
                    )}
                    {d.page < d.pages && (
                      <Link className="a-btn a-btn--line a-btn--sm" to={`/activity?page=${d.page + 1}`}>
                        Older →
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </Loaded>
      </section>
    </>
  );
}
