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
  return (
    <div className="a-loading" role="status">
      Loading…
    </div>
  );
}

// Detail pages show an iOS-style back button in the phone's top bar: the list they belong to.
function backFor(path: string): { to: string; label: string } | null {
  if (/^\/enquiries\/[^/]+/.test(path)) return { to: "/enquiries", label: "Enquiries" };
  if (/^\/products\/[^/]+/.test(path)) return { to: "/products", label: "Products" };
  if (/^\/pages\/.+/.test(path)) return { to: "/pages", label: "Website" };
  return null;
}

function Shell({ me }: { me: Me }) {
  const brand = useBrand();
  const dash = useQuery(dashboardQuery);
  const { signOut, pending } = useSignOut();
  const back = backFor(useLocation().pathname);
  const logo = <Logo style={brand.logo} image={brand.logoImage} name={brand.brand} />;
  const name = me.name || me.email;
  const role = me.role === "admin" ? "Administrator" : "Editor";
  const initial = name.charAt(0).toUpperCase();
  // the More sheet on phones: a profile cell that opens Account, and Sign out at the bottom
  const account = (
    <Link className="a-account" to="/account">
      <span className="a-account__avatar" aria-hidden="true">
        {initial}
      </span>
      <span className="a-account__who">
        <strong>{name}</strong>
        <span>{role} · Account</span>
      </span>
      <span className="a-chev">
        <Icon name="chevron" size={14} />
      </span>
    </Link>
  );
  const signOutButton = (
    <button className="a-more__danger" type="button" disabled={pending} onClick={signOut}>
      Sign out
    </button>
  );
  return (
    <div className="a-shell">
      <header className="a-top">
        {back ? (
          <Link to={back.to} className="a-top__back" aria-label={`Back to ${back.label}`}>
            <Icon name="back" size={20} />
            {back.label}
          </Link>
        ) : (
          <Link to="/" className="a-brand">
            {logo} <span>Admin</span>
          </Link>
        )}
        <a className="a-top__site" href={env.webUrl} target="_blank" rel="noopener" aria-label="View website (opens a new tab)">
          <Icon name="external" />
        </a>
      </header>
      <aside className="a-side">
        <Link to="/" className="a-brand">
          {logo} <span>Admin</span>
        </Link>
        <AdminNav newCount={dash.data?.newEnquiries ?? 0} isAdmin={me.role === "admin"} account={account} signOut={signOutButton} />
        <div className="a-nav-sep" />
        <nav className="a-nav" aria-label="Website">
          <a href={env.webUrl} target="_blank" rel="noopener">
            <span className="a-tile a-tile--grey" aria-hidden="true">
              <Icon name="external" size={15} />
            </span>
            <span className="a-nav__text">View website</span>
          </a>
        </nav>
        <div className="a-side__foot">
          <span className="a-account__avatar" aria-hidden="true">
            {initial}
          </span>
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
