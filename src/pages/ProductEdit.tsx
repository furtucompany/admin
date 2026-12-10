import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { api, unwrap } from "@/api/client";
import { categoriesQuery, productQuery } from "@/api/products";
import ProductForm from "@/components/ProductForm";
import { ConfirmButton, Loaded } from "@/components/ui";
import { useAction, useTitle } from "@/lib/hooks";
import { env } from "@/env";
import { fmtDateTime } from "@/lib/format";

export function NewProductPage() {
  useTitle("New product");
  const cats = useQuery(categoriesQuery);
  return (
    <>
      <div className="a-head">
        <div>
          <Link className="a-crumb" to="/products">
            ← Products
          </Link>
          <h1>New product</h1>
        </div>
      </div>
      <ProductForm categories={cats.data ?? []} />
    </>
  );
}

export default function EditProductPage() {
  const id = Number(useParams().id) || 0;
  const q = useQuery(productQuery(id));
  const cats = useQuery(categoriesQuery);
  const location = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  useTitle(q.data?.name ?? "Edit product");
  const created = !!(location.state as { created?: boolean } | null)?.created;

  const del = useAction(() => unwrap(api.DELETE("/v1/admin/products/{id}", { params: { path: { id } } })), {
    invalidate: [["products"], ["dashboard"], ["media"]],
    onDone: () => {
      qc.removeQueries({ queryKey: ["product", id] });
      void navigate("/products", { replace: true, state: { deleted: true } });
    },
  });

  return (
    <Loaded q={q} title="Edit product">
      {(product) => (
        <>
          <div className="a-head">
            <div>
              <Link className="a-crumb" to="/products">
                ← Products
              </Link>
              <h1>{product.name}</h1>
              <p>Last updated {fmtDateTime(product.updatedAt)}</p>
            </div>
            <div className="a-head__actions">
              {product.published && (
                <a className="a-btn a-btn--line" href={`${env.webUrl}/products/${product.slug}`} target="_blank" rel="noopener">
                  View on website ↗
                </a>
              )}
              <ConfirmButton message={`Delete “${product.name}”? This cannot be undone.`} onConfirm={() => del.run(undefined)} pending={del.pending} className="a-btn a-btn--danger">
                Delete
              </ConfirmButton>
            </div>
          </div>
          {del.error && (
            <p className="a-note a-note--err" style={{ marginBottom: 14 }}>
              {del.error}
            </p>
          )}
          <ProductForm key={product.id} product={product} categories={cats.data ?? []} created={created} />
        </>
      )}
    </Loaded>
  );
}
