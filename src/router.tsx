import { createBrowserRouter } from "react-router";
import { RouteError } from "./components/RouteError";
import PanelLayout, { AdminOnly } from "./pages/PanelLayout";

// Each page is its own chunk, loaded when first opened.
const page =
  <M extends Record<string, unknown>>(load: () => Promise<M>, name: keyof M = "default") =>
  async () => ({ Component: (await load())[name] as React.ComponentType });

export const router = createBrowserRouter([
  { path: "/login", lazy: page(() => import("./pages/Login")), errorElement: <RouteError /> },
  {
    path: "/",
    element: <PanelLayout />,
    errorElement: <RouteError />,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          { index: true, lazy: page(() => import("./pages/Dashboard")) },
          { path: "enquiries", lazy: page(() => import("./pages/Enquiries")) },
          { path: "enquiries/:id", lazy: page(() => import("./pages/EnquiryDetail")) },
          { path: "pages", lazy: page(() => import("./pages/Pages"), "PagesIndex") },
          { path: "pages/block/:id", lazy: page(() => import("./pages/Pages"), "BlockPage") },
          { path: "pages/:key", lazy: page(() => import("./pages/Pages"), "SectionPage") },
          { path: "products", lazy: page(() => import("./pages/Products")) },
          { path: "products/new", lazy: page(() => import("./pages/ProductEdit"), "NewProductPage") },
          { path: "products/:id", lazy: page(() => import("./pages/ProductEdit")) },
          { path: "content", lazy: page(() => import("./pages/Lists")) },
          { path: "media", lazy: page(() => import("./pages/Media")) },
          { path: "subscribers", lazy: page(() => import("./pages/Subscribers")) },
          { path: "account", lazy: page(() => import("./pages/Account")) },
          {
            element: <AdminOnly />,
            children: [
              { path: "settings", lazy: page(() => import("./pages/Settings"), "SettingsPage") },
              { path: "email", lazy: page(() => import("./pages/Settings"), "EmailPage") },
              { path: "users", lazy: page(() => import("./pages/Users")) },
              { path: "activity", lazy: page(() => import("./pages/Activity")) },
              { path: "system", lazy: page(() => import("./pages/System")) },
            ],
          },
          { path: "*", lazy: page(() => import("./pages/NotFound")) },
        ],
      },
    ],
  },
]);
