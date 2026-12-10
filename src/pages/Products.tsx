import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { api, unwrap } from "@/api/client";
import { errorMessage } from "@/api/errors";
import { productsQuery, type Product } from "@/api/products";
import { Loaded } from "@/components/ui";
import { useTitle } from "@/lib/hooks";
import { env } from "@/env";
import { imgSrc } from "@/lib/images";

export default function ProductsPage() {
  useTitle("Products");
  const [params] = useSearchParams();
  const location = useLocation();
  const d = params.get("dir");
  const dir = d === "export" || d === "import" ? d : null;
  const q = useQuery(productsQuery(dir));
  const deleted = (location.state as { deleted?: boolean } | null)?.deleted;

  return (
    <>
      <div className="a-head">
        <div>
          <h1>Products</h1>
          <p>Everything in the website&rsquo;s product catalog. Changes go live as soon as you save.</p>
        </div>
        <div className="a-head__actions">
          <Link className="a-btn" to="/products/new">
            Add product
          </Link>
        </div>
      </div>
      {deleted && (
        <p className="a-note a-note--ok" style={{ marginBottom: 14 }}>
          Product deleted.
        </p>
      )}

      <nav className="a-tabs">
        <Link to="/products" aria-current={!dir}>
          All
        </Link>
        <Link to="/products?dir=export" aria-current={dir === "export"}>
          Export
        </Link>
        <Link to="/products?dir=import" aria-current={dir === "import"}>
          Import
        </Link>
      </nav>

      <section className="a-card">
        <Loaded q={q}>
          {(rows) =>
            rows.length === 0 ? (
              <p className="a-empty">
                No products yet.{" "}
                <Link to="/products/new" style={{ color: "var(--a-blue)" }}>
                  Add the first one
                </Link>
                .
              </p>
            ) : (
              <div className="a-table-wrap">
                <table className="a-table a-table--cards">
                  <thead>
                    <tr>
                      <th style={{ width: 60 }} />
                      <th>Product</th>
                      <th>Direction</th>
                      <th className="a-hide-sm">Category</th>
                      <th className="a-hide-sm">Order</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <ProductRow key={r.id} r={r} />
                    ))}
                  </tbody>
                </table>
              </div>
            )
          }
        </Loaded>
      </section>
      <p style={{ marginTop: 10, color: "var(--a-muted)", fontSize: 12 }}>Click Live or Hidden to switch whether a product shows on the website.</p>
    </>
  );
}

function ProductRow({ r }: { r: Product }) {
  const qc = useQueryClient();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const toggle = async () => {
    setPending(true);
    setError("");
    try {
      await unwrap(api.POST("/v1/admin/products/{id}/toggle", { params: { path: { id: r.id } } }));
      await Promise.all([qc.invalidateQueries({ queryKey: ["products"] }), qc.invalidateQueries({ queryKey: ["product", r.id] }), qc.invalidateQueries({ queryKey: ["dashboard"] })]);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  };
  return (
    <tr>
      <td className="m-lead">{r.image ? <img className="a-thumb" src={imgSrc(r.image)} alt="" loading="lazy" /> : <span className="a-thumb" />}</td>
      <td className="m-main">
        <Link className="a-row-link" to={`/products/${r.id}`}>
          <span className="a-strong">{r.name}</span>
          <span className="a-sub a-hide-sm">{r.summary}</span>
        </Link>
      </td>
      <td className="m-sub">
        <span className={`a-badge a-badge--${r.direction}`}>{r.direction === "export" ? "Export" : "Import"}</span>
      </td>
      <td className="a-hide-sm">{r.category}</td>
      <td className="a-hide-sm">{r.sortOrder}</td>
      <td className="m-side">
        <button type="button" className={`a-badge ${r.published ? "a-badge--won" : "a-badge--off"}`} disabled={pending} onClick={toggle} title={error || undefined}>
          {pending ? "…" : r.published ? "Live" : "Hidden"}
        </button>
        {error && <span className="a-err">{error}</span>}
      </td>
      <td className="a-right a-nowrap m-side2">
        <Link className="a-btn a-btn--line a-btn--sm" to={`/products/${r.id}`}>
          Edit
        </Link>{" "}
        {r.published && (
          <a className="a-btn a-btn--line a-btn--sm" href={`${env.webUrl}/products/${r.slug}`} target="_blank" rel="noopener">
            View ↗
          </a>
        )}
      </td>
    </tr>
  );
}
