"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { isNavigationItemCurrent, mainNavigation } from "@/lib/navigation";

const NAV_ID = "site-navigation";
// Keep in step with the 900 px breakpoint in globals.css (menu below, one row from here up).
const DESKTOP_QUERY = "(min-width: 900px)";

const subscribeNothing = () => () => {};
// False while rendering on the server and during hydration, true afterwards.
function useHydrated() {
  return useSyncExternalStore(subscribeNothing, () => true, () => false);
}

export function SiteNav() {
  const pathname = usePathname() ?? "";
  const hydrated = useHydrated();
  // The menu is open only for the route it was opened on, so a route change closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const button = useRef<HTMLButtonElement>(null);
  const close = () => setOpenOn(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpenOn(null);
      button.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY);
    const onChange = (event: MediaQueryListEvent) => { if (event.matches) setOpenOn(null); };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return <>
    <button ref={button} type="button" className="menu-button" aria-expanded={open} aria-controls={NAV_ID} aria-label={open ? "Cerrar menú" : "Abrir menú"} data-hydrated={hydrated ? "true" : undefined} onClick={() => setOpenOn(open ? null : pathname)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
        {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
      </svg>
    </button>
    <nav id={NAV_ID} aria-label="Navegación principal" className="site-nav" data-hydrated={hydrated ? "true" : undefined} data-open={open ? "true" : undefined}>
      {mainNavigation.map(item => <Link key={item.href} href={item.href} aria-current={isNavigationItemCurrent(item.href, pathname) ? "page" : undefined} onClick={close}>{item.label}</Link>)}
    </nav>
  </>;
}
