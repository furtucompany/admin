import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { env } from "@/env";

type Item = { href: string; label: string; short?: string; count?: number; icon: keyof typeof ICONS };

// simple 24px line icons, drawn to match the admin's quiet style
const ICONS = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  inbox: "M3 13h5l1.5 3h5L16 13h5M5 5h14l2 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6z",
  page: "M4 4h16v16H4zM4 9h16M9 9v11",
  box: "M12 3 3 7.5v9L12 21l9-4.5v-9zM3 7.5 12 12l9-4.5M12 12v9",
  leaf: "M5 19c0-8 5-14 15-15-1 10-7 15-15 15zM5 19l7-7",
  photo: "M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4M15.5 9.5h.01",
  people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.5-3.5 3-5.5 6.5-5.5s6 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5c2 .6 3.2 2.5 3.5 5.5",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  mail: "M3 5h18v14H3zM3 6l9 7 9-7",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c.6-4 3.8-6.5 8-6.5s7.4 2.5 8 6.5",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  out: "M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5M10 16l-4-4 4-4M6 12h10",
  external: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  pulse: "M3 12h4l2-6 4 12 2-6h6",
};

export function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={name === "more" ? 3 : 1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

// The admin menu: a sidebar on computers; on phones a tab bar at the bottom with the four
// most-used pages and "More" for the rest, the way phone apps are laid out.
export default function AdminNav({ newCount, isAdmin, account }: { newCount: number; isAdmin: boolean; account: ReactNode }) {
  const path = useLocation().pathname;
  const [more, setMore] = useState(false);
  const sheet = useRef<HTMLDialogElement>(null);

  const main: Item[] = [
    { href: "/", label: "Dashboard", short: "Home", icon: "home" },
    { href: "/enquiries", label: "Enquiries", count: newCount, icon: "inbox" },
    { href: "/pages", label: "Website content", short: "Website", icon: "page" },
    { href: "/products", label: "Products", icon: "box" },
  ];
  const rest: Item[] = [
    { href: "/content", label: "Origins, tea & FAQ", icon: "leaf" },
    { href: "/media", label: "Media library", icon: "photo" },
    { href: "/subscribers", label: "Subscribers", icon: "people" },
    ...(isAdmin
      ? ([
          { href: "/settings", label: "Settings", icon: "gear" },
          { href: "/email", label: "Email", icon: "mail" },
          { href: "/users", label: "Users", icon: "user" },
          { href: "/activity", label: "Activity", icon: "clock" },
          { href: "/system", label: "System", icon: "pulse" },
        ] as Item[])
      : []),
  ];
  const isOn = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));
  const inMore = rest.some((i) => isOn(i.href)) || path.startsWith("/account");

  // close the sheet after navigating
  useEffect(() => {
    sheet.current?.close();
  }, [path]);
  useEffect(() => {
    const d = sheet.current;
    if (!d) return;
    if (more && !d.open) d.showModal();
    if (!more && d.open) d.close();
  }, [more]);

  return (
    <>
      <nav className="a-nav a-desk" aria-label="Admin">
        {[...main, ...rest].map((i) => (
          <Link key={i.href} to={i.href} aria-current={isOn(i.href) ? "page" : undefined}>
            {i.label}
            {i.count ? <span className="a-count">{i.count}</span> : null}
          </Link>
        ))}
      </nav>

      <nav className="a-tabbar" aria-label="Admin">
        {main.map((i) => (
          <Link key={i.href} to={i.href} aria-current={isOn(i.href) ? "page" : undefined}>
            <span className="a-tabbar__icon">
              <Icon name={i.icon} />
              {i.count ? <span className="a-tabbar__badge">{i.count > 99 ? "99+" : i.count}</span> : null}
            </span>
            {i.short ?? i.label}
          </Link>
        ))}
        <button type="button" aria-current={inMore ? "page" : undefined} aria-haspopup="dialog" aria-expanded={more} onClick={() => setMore(true)}>
          <span className="a-tabbar__icon">
            <Icon name="more" />
          </span>
          More
        </button>
      </nav>

      <dialog className="a-dialog a-more" ref={sheet} aria-label="More" onClose={() => setMore(false)} onClick={(e) => e.target === e.currentTarget && setMore(false)}>
        <div className="a-sheet__grab" aria-hidden="true" />
        <div className="a-more__list">
          {rest.map((i) => (
            <Link key={i.href} to={i.href} aria-current={isOn(i.href) ? "page" : undefined} onClick={() => setMore(false)}>
              <Icon name={i.icon} />
              {i.label}
            </Link>
          ))}
          <a href={env.webUrl} target="_blank" rel="noopener" onClick={() => setMore(false)}>
            <Icon name="external" />
            View website
          </a>
        </div>
        <div className="a-more__account">{account}</div>
        <button type="button" className="a-btn a-btn--line a-more__close" onClick={() => setMore(false)}>
          Close
        </button>
      </dialog>
    </>
  );
}
