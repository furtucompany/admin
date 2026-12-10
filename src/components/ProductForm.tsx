import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router";
import { api, unwrap } from "@/api/client";
import type { Product, Spec } from "@/api/products";
import { slugify } from "@/lib/utils";
import ImagePicker from "./ImagePicker";
import { formValues, useAction } from "@/lib/hooks";

const COMMON_LABELS = ["Grades", "HS code", "Packing", "Moisture", "Purity", "Loading", "Minimum order", "Origins", "Types", "Availability", "New crop", "Shipments"];

type Input = {
  name: string;
  slug: string;
  direction: "export" | "import";
  category: string;
  summary: string;
  description: string;
  image: string;
  imageAlt: string;
  sortOrder: string;
  published: boolean;
  specs: Spec[];
};

export default function ProductForm({ product, categories, created }: { product?: Product; categories: string[]; created?: boolean }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!product);
  const [summary, setSummary] = useState(product?.summary ?? "");
  const [specs, setSpecs] = useState<Spec[]>(
    product?.specs.length
      ? product.specs
      : [
          { label: "HS code", value: "" },
          { label: "Packing", value: "" },
        ],
  );
  const [image, setImage] = useState(product?.image ?? "");

  const save = useAction(
    async (body: Input) => {
      // empty spec rows are dropped, as wako did
      const payload = { ...body, specs: body.specs.filter((s) => s.label.trim() && s.value.trim()) };
      return product
        ? unwrap(api.PUT("/v1/admin/products/{id}", { params: { path: { id: product.id } }, body: payload }))
        : unwrap(api.POST("/v1/admin/products", { body: payload }));
    },
    {
      invalidate: [["products"], ["product-categories"], ["dashboard"], ["media"]],
      onDone: (res) => {
        const saved = res.product as Product;
        qc.setQueryData(["product", saved.id], saved);
        if (!product) void navigate(`/products/${saved.id}`, { replace: true, state: { created: true } });
      },
    },
  );
  const ok = save.ok ?? (created && !save.error && !save.pending ? "Product created. It is live on the website." : undefined);

  const err = (k: string) => save.fields[k];
  const cls = (k: string, extra = "") => `a-field${extra}${err(k) ? " is-invalid" : ""}`;

  const moveSpec = (i: number, d: -1 | 1) =>
    setSpecs((s) => {
      const n = [...s];
      [n[i], n[i + d]] = [n[i + d], n[i]];
      return n;
    });

  return (
    <form
      className="a-grid2"
      onSubmit={(e) => {
        e.preventDefault();
        const v = formValues(e.currentTarget);
        save.run({
          name,
          slug,
          direction: v.direction === "import" ? "import" : "export",
          category: v.category ?? "",
          summary,
          description: v.description ?? "",
          image,
          imageAlt: v.imageAlt ?? "",
          sortOrder: v.sortOrder ?? "0",
          published: v.published === "on",
          specs,
        });
      }}
    >
      <div className="a-stack">
        <section className="a-card">
          <div className="a-card__head">
            <h2>Product</h2>
          </div>
          <div className="a-card__body a-form a-form--2">
            <label className={cls("name", " a-field--full")}>
              <span>Name</span>
              <input
                type="text"
                name="name"
                value={name}
                required
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
              />
              {err("name") && <span className="a-err">{err("name")}</span>}
            </label>
            <label className={cls("direction")}>
              <span>Direction</span>
              <select name="direction" defaultValue={product?.direction ?? "export"}>
                <option value="export">Export (from Ethiopia)</option>
                <option value="import">Import (into Ethiopia)</option>
              </select>
            </label>
            <label className={cls("category")}>
              <span>Category</span>
              <input type="text" name="category" list="categories" defaultValue={product?.category ?? ""} required placeholder="e.g. Pulses" />
              <datalist id="categories">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              {err("category") ? <span className="a-err">{err("category")}</span> : <small>Used for the filter chips on the website.</small>}
            </label>
            <label className={cls("summary", " a-field--full")}>
              <span>Short summary</span>
              <input type="text" name="summary" value={summary} maxLength={240} onChange={(e) => setSummary(e.target.value)} placeholder="One line shown on the product card" />
              <small>{summary.length}/240</small>
            </label>
            <label className={cls("description", " a-field--full")}>
              <span>Description (optional)</span>
              <textarea name="description" rows={5} defaultValue={product?.description ?? ""} placeholder="Shown on the product's own page. Leave a blank line between paragraphs." />
            </label>
          </div>
        </section>

        <section className="a-card">
          <div className="a-card__head">
            <h2>Specifications</h2>
            <p>The first three rows show on the product card.</p>
          </div>
          <div className="a-card__body">
            <div className="a-rows">
              {specs.map((s, i) => (
                <div className="a-rowed a-rowed--spec" key={i} style={{ gridTemplateColumns: "180px 1fr auto" }}>
                  <input aria-label="Label" list="spec-labels" value={s.label} placeholder="Label" onChange={(e) => setSpecs((all) => all.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                  <input aria-label="Value" value={s.value} placeholder="Value" onChange={(e) => setSpecs((all) => all.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
                  <div className="a-rowed__tools">
                    <button type="button" className="a-icon" aria-label="Move up" disabled={i === 0} onClick={() => moveSpec(i, -1)}>
                      ↑
                    </button>
                    <button type="button" className="a-icon" aria-label="Move down" disabled={i === specs.length - 1} onClick={() => moveSpec(i, 1)}>
                      ↓
                    </button>
                    <button type="button" className="a-icon a-icon--del" aria-label="Remove row" onClick={() => setSpecs((all) => all.filter((_, j) => j !== i))}>
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <datalist id="spec-labels">
              {COMMON_LABELS.map((l) => (
                <option key={l} value={l} />
              ))}
            </datalist>
            <button type="button" className="a-btn a-btn--line a-btn--sm" style={{ marginTop: 10 }} onClick={() => setSpecs((s) => [...s, { label: "", value: "" }])}>
              + Add row
            </button>
            {err("specs") && (
              <p className="a-msg a-msg--err" style={{ marginTop: 8 }}>
                {err("specs")}
              </p>
            )}
          </div>
        </section>
      </div>

      <div className="a-stack">
        <section className="a-card">
          <div className="a-card__head">
            <h2>Photo</h2>
          </div>
          <div className="a-card__body a-form">
            <ImagePicker value={image} onChange={setImage} hint="Choose from the media library or upload a new photo. Landscape works best." />
            {err("image") && <span className="a-msg a-msg--err">{err("image")}</span>}
            <label className="a-field">
              <span>Photo description (alt text)</span>
              <input type="text" name="imageAlt" defaultValue={product?.imageAlt ?? ""} placeholder="What the photo shows, for screen readers and Google" />
            </label>
          </div>
        </section>

        <section className="a-card">
          <div className="a-card__head">
            <h2>Publishing</h2>
          </div>
          <div className="a-card__body a-form">
            <label className="a-check">
              <input type="checkbox" name="published" defaultChecked={product?.published ?? true} />
              Show on the website
            </label>
            <label className={cls("slug")}>
              <span>Page address</span>
              <input
                type="text"
                name="slug"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setSlugTouched(true);
                }}
              />
              {err("slug") ? <span className="a-err">{err("slug")}</span> : <small>/products/{slugify(slug || name) || "…"}</small>}
            </label>
            <label className={cls("sortOrder")}>
              <span>Sort order</span>
              <input type="number" name="sortOrder" min={0} max={9999} defaultValue={product?.sortOrder ?? 0} />
              {err("sortOrder") ? <span className="a-err">{err("sortOrder")}</span> : <small>Lower numbers appear first within export or import.</small>}
            </label>
          </div>
          <div className="a-sticky-save">
            <button className="a-btn" type="submit" disabled={save.pending}>
              {save.pending ? "Saving…" : product ? "Save changes" : "Create product"}
            </button>
            {ok && <span className="a-msg a-msg--ok">{ok}</span>}
            {save.error && <span className="a-msg a-msg--err">{save.error}</span>}
          </div>
        </section>
      </div>
    </form>
  );
}
