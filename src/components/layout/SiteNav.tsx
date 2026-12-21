"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isNavigationItemCurrent, mainNavigation } from "@/lib/navigation";

export function SiteNav() {
  const pathname = usePathname();
  return <nav aria-label="Navegación principal" className="site-nav">
    {mainNavigation.map(item => <Link key={item.href} href={item.href} aria-current={isNavigationItemCurrent(item.href, pathname) ? "page" : undefined}>{item.label}</Link>)}
  </nav>;
}
