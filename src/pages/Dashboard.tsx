import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import { Icon, Tile } from "@/components/AdminNav";
import { Loaded } from "@/components/ui";
import { useNow, useTitle } from "@/lib/hooks";
import { fmtDateTime, STATUS_LABEL, timeAgo } from "@/lib/format";
import { dashboardQuery, useMe } from "@/lib/session";

export default function Dashboard() {
  useTitle("Dashboard");
  const me = useMe();
  const [params] = useSearchParams();
  const q = useQuery(dashboardQuery);
  const now = useNow();

  return (
    <>
      <div className="a-head">
        <div>
          <h1>Good to see you{me.name ? `, ${me.name.split(" ")[0]}` : ""}.</h1>
          <p>Here&rsquo;s what&rsquo;s happening on the website.</p>
        </div>
        <div className="a-head__actions">
          <Link className="a-btn a-btn--line" to="/pages">
            Edit website
          </Link>
          <Link className="a-btn a-btn--line" to="/products/new">
            Add product
          </Link>
          <Link className="a-btn" to="/enquiries?status=new">
            Open new enquiries
          </Link>
        </div>
      </div>
      {params.has("denied") && (
        <p className="a-note a-note--err" style={{ marginBottom: 16 }}>
          That page is only available to administrators.
        </p>
      )}

      <Loaded q={q}>
        {(d) => {
          const max = Math.max(1, ...d.byIntent.map((b) => b.n));
          return (
            <>
              <div className="a-stats">
                {(
                  [
                    { n: d.newEnquiries, label: "New enquiries", to: "/enquiries?status=new", link: "Review", icon: "inbox", tone: "blue" },
                    { n: d.enquiriesThisMonth, label: "Enquiries, last 30 days", to: "/enquiries", link: "All enquiries", icon: "clock", tone: "indigo" },
                    { n: d.publishedProducts, label: "Products on the site", to: "/products", link: "Manage", icon: "box", tone: "brown" },
                    { n: d.activeSubscribers, label: "Newsletter subscribers", to: "/subscribers", link: "View", icon: "people", tone: "teal" },
                  ] as const
                ).map((s) => (
                  <div className="a-card a-stat" key={s.label}>
                    <div className="a-stat__top">
                      <Tile icon={s.icon} tone={s.tone} size={17} />
                      <strong>{s.n}</strong>
                    </div>
                    <span>{s.label}</span>
                    <Link to={s.to}>
                      {s.link}
                      <Icon name="chevron" size={11} />
                    </Link>
                  </div>
                ))}
              </div>

              <div className="a-grid2">
                <section className="a-card">
                  <div className="a-card__head">
                    <h2>Latest enquiries</h2>
                    <Link className="a-linkbtn" to="/enquiries">
                      See all
                    </Link>
                  </div>
                  {d.recent.length === 0 ? (
                    <p className="a-empty">No enquiries yet. They appear here as soon as someone sends the quote form.</p>
                  ) : (
                    <div className="a-table-wrap">
                      <table className="a-table a-table--cards">
                        <tbody>
                          {d.recent.map((r) => (
                            <tr key={r.id}>
                              <td className="m-main">
                                <Link className="a-row-link" to={`/enquiries/${r.id}`}>
                                  <span className="a-strong">
                                    {r.name}
                                    {r.company ? ` · ${r.company}` : ""}
                                  </span>
                                  <span className="a-sub">{r.product || r.intent}</span>
                                </Link>
                              </td>
                              <td className="m-side2">
                                <span className={`a-badge a-badge--${r.status}`}>{STATUS_LABEL[r.status]}</span>
                              </td>
                              <td className="a-right a-nowrap a-sub a-when m-side" title={fmtDateTime(r.createdAt)}>
                                {timeAgo(r.createdAt, now)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
                <section className="a-card">
                  <div className="a-card__head">
                    <h2>What buyers ask for</h2>
                    <p>Last 30 days</p>
                  </div>
                  <div className="a-card__body">
                    {d.byIntent.length === 0 ? (
                      <p className="a-sub" style={{ color: "var(--a-muted)" }}>
                        No data yet.
                      </p>
                    ) : (
                      <div className="a-bars">
                        {d.byIntent.map((b) => (
                          <div className="a-bar" key={b.intent}>
                            <span>{b.intent}</span>
                            <strong>{b.n}</strong>
                            <i>
                              <b style={{ width: `${(b.n / max) * 100}%` }} />
                            </i>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              </div>
            </>
          );
        }}
      </Loaded>
    </>
  );
}
