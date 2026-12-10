import { isRouteErrorResponse, useRouteError } from "react-router";

/** Shown when a page fails to load: usually a new version was deployed while the tab was open. */
export function RouteError() {
  const error = useRouteError();
  const stale = error instanceof TypeError && /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(error.message);
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main className="a-main" style={{ maxWidth: 640, margin: "40px auto" }}>
      <div className="a-head">
        <div>
          <h1>{notFound ? "Page not found" : stale ? "A new version is ready" : "Something went wrong"}</h1>
          <p>{stale ? "The admin was updated while this tab was open. Reload to continue." : notFound ? "This admin page does not exist." : "This page could not be shown. Reload to try again."}</p>
        </div>
      </div>
      <button type="button" className="a-btn" onClick={() => window.location.reload()}>
        Reload
      </button>{" "}
      <a className="a-btn a-btn--line" href="/">
        Dashboard
      </a>
    </main>
  );
}
