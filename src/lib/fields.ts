// The shape of the content fields the API describes (GET /v1/admin/content/definitions).
// Mirrors backend src/content/fields.ts; the API validates everything that is saved.

type Base = { key: string; label: string; hint?: string };
export type Field =
  | (Base & { type: "text"; max?: number; placeholder?: string })
  | (Base & { type: "textarea"; max?: number; rows?: number })
  | (Base & { type: "toggle" })
  | (Base & { type: "select"; options: { value: string; label: string }[] })
  | (Base & { type: "image" })
  | (Base & { type: "link" })
  | (Base & { type: "strings"; max?: number; itemLabel?: string })
  | (Base & { type: "list"; fields: Field[]; max?: number; itemLabel?: string; titleKey?: string })
  | (Base & { type: "group"; fields: Field[] });

export type Obj = Record<string, unknown>;

export type LinkGroup = { label: string; options: { value: string; label: string }[] };

/** An empty item for a list field: what the API's blank() returns for the same fields. */
export function blank(fields: Field[]): Obj {
  const out: Obj = {};
  for (const f of fields) {
    switch (f.type) {
      case "toggle":
        out[f.key] = false;
        break;
      case "select":
        out[f.key] = f.options[0]?.value ?? "";
        break;
      case "strings":
      case "list":
        out[f.key] = [];
        break;
      case "group":
        out[f.key] = blank(f.fields);
        break;
      default:
        out[f.key] = "";
    }
  }
  return out;
}
