import type { ReactNode } from "react";
import { errorMessage } from "@/api/errors";

/** The loading skeleton wako showed while an admin page loaded. */
export function PageLoading() {
  return (
    <div aria-busy="true">
      <div className="a-head">
        <div>
          <div className="a-skel" style={{ width: 220, height: 30 }} />
          <div className="a-skel" style={{ width: 340, height: 14, marginTop: 10 }} />
        </div>
      </div>
      <div className="a-card" style={{ padding: 18 }}>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="a-skel" style={{ height: 18, margin: "10px 0", width: `${90 - i * 7}%` }} />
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

