import type { ReactNode } from "react";
import { errorMessage } from "@/api/errors";

/** The loading skeleton shown while an admin page loads: a large title and a grouped list. */
export function PageLoading() {
  return (
    <div aria-busy="true" role="status" aria-label="Loading">
      <div className="a-head">
        <div>
          <div className="a-skel" style={{ width: 200, height: 32 }} />
          <div className="a-skel" style={{ width: "min(340px, 80%)", height: 14, marginTop: 12 }} />
        </div>
      </div>
      <div className="a-card a-skel-list">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="a-skel-row">
            <div className="a-skel a-skel--dot" />
            <div>
              <div className="a-skel" style={{ height: 14, width: `${78 - i * 6}%` }} />
              <div className="a-skel" style={{ height: 11, width: `${52 - i * 4}%`, marginTop: 8 }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PageError({ error, title }: { error: unknown; title?: string }) {
  return (
    <>
      {title && (
        <div className="a-head">
          <div>
            <h1>{title}</h1>
          </div>
        </div>
      )}
      <p className="a-note a-note--err" role="alert">
        {errorMessage(error)}
      </p>
    </>
  );
}

/** Renders a page once its query has data; a skeleton before, the error message on failure. */
export function Loaded<T>({ q, title, children }: { q: { data: T | undefined; error: unknown; isPending: boolean }; title?: string; children: (data: T) => ReactNode }) {
  if (q.data !== undefined) return <>{children(q.data)}</>;
  if (q.error) return <PageError error={q.error} title={title} />;
  return <PageLoading />;
}

/** Asks before running a destructive action (wako's ConfirmButton). */
export function ConfirmButton({
  message,
  onConfirm,
  pending,
  children,
  className = "a-btn a-btn--danger a-btn--sm",
}: {
  message: string;
  onConfirm: () => void;
  pending?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      onClick={() => {
        if (window.confirm(message)) onConfirm();
      }}
    >
      {pending ? "…" : children}
    </button>
  );
}

