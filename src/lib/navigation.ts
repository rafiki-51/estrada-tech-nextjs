export type NavigationItem = { href: string; label: string };

export const mainNavigation: readonly NavigationItem[] = [
  { href: "/#soluciones", label: "Soluciones" },
  { href: "/about", label: "Nosotros" },
  { href: "/#metodologia", label: "Cómo trabajamos" },
  { href: "/projects", label: "Proyectos" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contacto" },
];

// A route link is current on its own path and its descendants; in-page anchors never are.
export function isNavigationItemCurrent(href: string, pathname: string | null | undefined): boolean {
  if (!pathname || href.includes("#") || href === "/") return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}
