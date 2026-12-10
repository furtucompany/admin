import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router";
import { api, unwrap } from "@/api/client";
import ContentEditor from "@/components/ContentEditor";
import PageLayout from "@/components/PageLayout";
import { ConfirmButton, Loaded } from "@/components/ui";
import { useAction, useTitle } from "@/lib/hooks";
import { env } from "@/env";
import type { Field, LinkGroup, Obj } from "@/lib/fields";
import { fmtDateTime } from "@/lib/format";
import { rowEdited, rowHref, type PageRow } from "@/lib/pages";

const pagesQuery = { queryKey: ["content-pages"], queryFn: () => unwrap(api.GET("/v1/admin/content/pages")) } as const;

type Detail = { key: string; title: string; description: string; anchor: string; kind?: string; fields: Field[]; value: Obj; updatedAt: string | null; links: LinkGroup[] };

export function PagesIndex() {
  useTitle("Website content");
  const q = useQuery(pagesQuery);
  return (
    <>
      <div className="a-head">
        <div>
          <h1>Website content</h1>
          <p>Every section, heading, paragraph, photo and list on the site. Add, move, hide or remove sections; changes go live as soon as you save.</p>
        </div>
        <div className="a-head__actions">
          <a className="a-btn a-btn--line" href={env.webUrl} target="_blank" rel="noopener">
            View website ↗
          </a>
        </div>
      </div>
      <Loaded q={q}>
        {(d) => (
          <div className="a-stack">
            <PageLayout fixed={d.fixed as PageRow[]} initial={d.order as PageRow[]} kinds={d.blockTypes} />

            <section className="a-card">
              <div className="a-card__head">
                <h2>On every page</h2>
              </div>
              <div className="a-table-wrap">
                <table className="a-table a-table--cards">
                  <tbody>
                    {(d.everyPage as PageRow[]).map((r) => (
                      <tr key={r.key}>
                        <td className="m-main">
                          <Link className="a-row-link" to={rowHref(r)}>
                            <span className="a-strong">{r.title}</span>
                            <span className="a-sub">{r.sub}</span>
                          </Link>
                        </td>
                        <td className="a-right a-nowrap a-sub a-hide-sm">{rowEdited(r)}</td>
                        <td className="a-right m-side">
                          <Link className="a-btn a-btn--line a-btn--sm" to={rowHref(r)}>
                            Edit
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <p className="a-note a-note--info">Products, coffee origins, tea grades and FAQ questions have their own pages in the menu. Email, phone, address and social links are under Settings.</p>
          </div>
        )}
      </Loaded>
    </>
  );
}

// The editor keeps its own copy while someone types, so the data loads once per page visit.
const once = { staleTime: Infinity, refetchOnWindowFocus: false, gcTime: 0 } as const;

export function SectionPage() {
  const key = useParams().key ?? "";
  const q = useQuery({
    queryKey: ["content-item", "section", key],
    queryFn: () => unwrap(api.GET("/v1/admin/content/sections/{key}", { params: { path: { key } } })) as Promise<Detail>,
    ...once,
  });
  useTitle(q.data?.title ?? "Edit content");
  return (
    <Loaded q={q} title="Edit content">
      {(s) => (
        <>
          <div className="a-head">
            <div>
              <Link className="a-crumb" to="/pages">
                ← Website content
              </Link>
              <h1>{s.title}</h1>
              <p>
                {s.description} {s.updatedAt ? `Last edited ${fmtDateTime(s.updatedAt)}.` : ""}
              </p>
            </div>
            <div className="a-head__actions">
              <a className="a-btn a-btn--line" href={s.anchor ? `${env.webUrl}/#${s.anchor}` : env.webUrl} target="_blank" rel="noopener">
                View on website ↗
              </a>
            </div>
          </div>
          <ContentEditor key={s.key} target={{ kind: "section", key: s.key }} fields={s.fields} initial={s.value} links={s.links} customised={!!s.updatedAt} />
        </>
      )}
    </Loaded>
  );
}

export function BlockPage() {
  const id = useParams().id ?? "";
  const navigate = useNavigate();
  const q = useQuery({
    queryKey: ["content-item", "block", id],
    queryFn: () => unwrap(api.GET("/v1/admin/content/blocks/{id}", { params: { path: { id } } })) as Promise<Detail>,
    ...once,
  });
  useTitle(q.data?.title ?? "Edit section");
  const del = useAction(() => unwrap(api.DELETE("/v1/admin/content/blocks/{id}", { params: { path: { id } } })), {
    invalidate: [["content-pages"]],
    onDone: () => void navigate("/pages"),
  });
  return (
    <Loaded q={q} title="Edit section">
      {(b) => (
        <>
          <div className="a-head">
            <div>
              <Link className="a-crumb" to="/pages">
                ← Website content
              </Link>
              <h1>{b.title}</h1>
              <p>
                {b.description} Last edited {fmtDateTime(b.updatedAt)}.
              </p>
            </div>
            <div className="a-head__actions">
              <a className="a-btn a-btn--line" href={`${env.webUrl}/#${b.anchor}`} target="_blank" rel="noopener">
                View on website ↗
              </a>
              <ConfirmButton
                className="a-btn a-btn--danger"
                message={`Delete "${b.title}"? Its text and settings will be removed. Photos stay in the media library.`}
                onConfirm={() => del.run(undefined)}
                pending={del.pending}
              >
                {del.pending ? "Deleting…" : "Delete section"}
              </ConfirmButton>
            </div>
          </div>
          {del.error && (
            <p className="a-note a-note--err" style={{ marginBottom: 16 }}>
              {del.error}
            </p>
          )}
          {!b.value.visible && (
            <p className="a-note a-note--info" style={{ marginBottom: 16 }}>
              This section is hidden from visitors. Tick “Show this section on the website” below and save when it is ready.
            </p>
          )}
          <ContentEditor key={b.key} target={{ kind: "block", id }} fields={b.fields} initial={b.value} links={b.links} customised={false} canReset={false} />
        </>
      )}
    </Loaded>
  );
}
