import { useQuery } from "@tanstack/react-query";
import { api, unwrap } from "@/api/client";
import { Loaded } from "@/components/ui";
import { useAction, useNow, useTitle } from "@/lib/hooks";
import { env } from "@/env";
import { fmtDateTime, timeAgo } from "@/lib/format";

const systemQuery = { queryKey: ["system"], queryFn: () => unwrap(api.GET("/v1/admin/system")) } as const;

export default function SystemPage() {
  useTitle("System");
  const q = useQuery(systemQuery);
  const clear = useAction(() => unwrap(api.DELETE("/v1/admin/system/errors")), { invalidate: [["system"]] });
  const now = useNow();
  return (
    <>
      <div className="a-head">
        <div>
          <h1>System</h1>
          <p>Health of the website: database, backups, email, and errors seen by visitors or the server.</p>
        </div>
        <div className="a-head__actions">
          <a className="a-btn a-btn--line" href={`${env.apiUrl}/v1/admin/export/backup.json`}>
            Download backup
          </a>
        </div>
      </div>
      <Loaded q={q}>
        {(d) => (
          <div className="a-stack">
            <section className="a-card">
              <ul className="a-checks">
                {d.checks.map((c) => (
                  <li key={c.label}>
                    <span className={`a-dot ${c.ok ? "a-dot--ok" : "a-dot--warn"}`} aria-hidden="true" />
                    <div>
                      <strong>{c.label}</strong> <span className="a-sr">{c.ok ? "(fine)" : "(needs attention)"}</span>
                      <span className="a-sub">{c.text}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="a-card">
              <div className="a-card__head">
                <h2>Errors</h2>
                {d.errors.length > 0 && (
                  <button type="button" className="a-btn a-btn--line a-btn--sm" disabled={clear.pending} onClick={() => clear.run(undefined)}>
                    {clear.pending ? "…" : "Clear list"}
                  </button>
                )}
              </div>
              {clear.error && (
                <p className="a-note a-note--err" style={{ margin: "12px 14px 0" }}>
                  {clear.error}
                </p>
              )}
              {d.errors.length === 0 ? (
                <p className="a-empty">No errors recorded. Problems on the website will be listed here.</p>
              ) : (
                <div className="a-table-wrap">
                  <table className="a-table a-table--cards">
                    <thead>
                      <tr>
                        <th>Error</th>
                        <th>Where</th>
                        <th className="a-right">Times</th>
                        <th>Last seen</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.errors.map((e) => (
                        <tr key={e.id}>
                          <td className="m-main">
                            <details>
                              <summary className="a-strong">{e.message}</summary>
                              <pre className="a-pre">{e.detail || "No details."}</pre>
                            </details>
                          </td>
                          <td className="m-sub">
                            <span className="a-badge">{e.source === "server" ? "Server" : "Browser"}</span> {e.path || "/"}
                          </td>
                          <td className="a-right m-side">{e.count}</td>
                          <td className="a-nowrap a-when m-foot" title={fmtDateTime(e.lastAt)}>
                            {timeAgo(e.lastAt, now)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
            <p style={{ color: "var(--a-muted)", fontSize: 12 }}>
              Uptime monitors can check <code>{env.apiUrl}/health</code>. Set <code>ERROR_WEBHOOK_URL</code> on the API to get a message in Slack or Discord the first time an error appears.
              {d.lastBackupAt ? ` Last backup download ${fmtDateTime(d.lastBackupAt)}.` : ""}
            </p>
          </div>
        )}
      </Loaded>
    </>
  );
}
