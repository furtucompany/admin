import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router";
import { api, unwrap } from "@/api/client";
import AdminNav, { Icon } from "@/components/AdminNav";
import Logo from "@/components/Logo";
import { PageError, PageLoading } from "@/components/ui";
import { env } from "@/env";
import { dashboardQuery, useBrand, useMeQuery, type Me } from "@/lib/session";


function useSignOut() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const signOut = async () => {
    setPending(true);
    try {
      await unwrap(api.POST("/v1/auth/logout"));
    } catch {
      // the session is gone either way once the cookie is cleared or expired
    }
    qc.clear();
    void navigate("/login", { replace: true });
  };
  return { signOut, pending };
}

export default function PanelLayout() {
  const me = useMeQuery();
  if (me.data) return <Shell me={me.data} />;
  if (me.error) {
    // 401 is handled by the query client (back to the sign-in page)
    return (
      <main className="a-main" style={{ maxWidth: 640, margin: "40px auto" }}>
        <PageError error={me.error} />
      </main>
    );
  }
  return <div className="a-loading">Loading…</div>;
}

function Shell({ me }: { me: Me }) {
  const brand = useBrand();
  const dash = useQuery(dashboardQuery);
  const { signOut, pending } = useSignOut();
  const logo = <Logo style={brand.logo} image={brand.logoImage} name={brand.brand} />;
  const name = me.name || me.email;
  const role = me.role === "admin" ? "Administrator" : "Editor";
  const account = (
    <div className="a-account">
      <span className="a-account__avatar" aria-hidden="true">
        {name.charAt(0).toUpperCase()}
      </span>
      <span className="a-account__who">
        <strong>{name}</strong>
        <span>{role}</span>
      </span>
      <Link className="a-btn a-btn--line a-btn--sm" to="/account">
        Account
      </Link>
      <button className="a-btn a-btn--line a-btn--sm" type="button" disabled={pending} onClick={signOut}>
        Sign out
      </button>
    </div>
  );
  return (
    <div className="a-shell">
      <header className="a-top">
        <Link to="/" className="a-brand">
          {logo} <span>Admin</span>
        </Link>
        <a className="a-top__site" href={env.webUrl} target="_blank" rel="noopener" aria-label="View website (opens a new tab)">
          <Icon name="external" />
        </a>
      </header>
      <aside className="a-side">
        <Link to="/" className="a-brand">
          {logo} <span>Admin</span>
        </Link>
        <AdminNav newCount={dash.data?.newEnquiries ?? 0} isAdmin={me.role === "admin"} account={account} />
        <div className="a-nav-sep" />
        <nav className="a-nav">
          <a href={env.webUrl} target="_blank" rel="noopener">
            View website ↗
          </a>
        </nav>
        <div className="a-side__foot">
          <strong>{name}</strong>
          <span>{role}</span>
          <div className="a-links">
            <Link to="/account">Account</Link>
            <button type="button" disabled={pending} onClick={signOut}>
              Sign out
            </button>
          </div>
        </div>
      </aside>
      <main className="a-main">
        <Outlet context={{ me }} />
      </main>
    </div>
  );
}

/** Pages only administrators may open; editors are sent to the dashboard with a note. */
export function AdminOnly() {
  const me = useMeQuery().data;
  const ctx = { me };
  const location = useLocation();
  if (!me) return <PageLoading />;
  if (me.role !== "admin") return <Navigate to="/?denied=1" replace state={{ from: location.pathname }} />;
  return <Outlet context={ctx} />;
}
