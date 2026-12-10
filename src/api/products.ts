import { api, unwrap } from "./client";

export type Spec = { label: string; value: string };
export type Product = {
  id: number;
  name: string;
  slug: string;
  direction: "export" | "import";
  category: string;
  summary: string;
  description: string;
  image: string;
  imageAlt: string;
  specs: Spec[];
  sortOrder: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
};

export const productsQuery = (dir: "export" | "import" | null) =>
  ({
    queryKey: ["products", dir ?? "all"],
    queryFn: () => unwrap(api.GET("/v1/admin/products", { params: { query: dir ? { dir } : {} } })) as Promise<Product[]>,
  }) as const;

export const productQuery = (id: number) =>
  ({
    queryKey: ["product", id],
    queryFn: () => unwrap(api.GET("/v1/admin/products/{id}", { params: { path: { id } } })) as Promise<Product>,
  }) as const;

export const categoriesQuery = { queryKey: ["product-categories"], queryFn: () => unwrap(api.GET("/v1/admin/products/categories")) } as const;
