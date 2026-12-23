import { organizationLogoPath, organizationLogoSize } from "./social-image";

export const organizationName = "Estrada Engineering";

// Stable entity id shared by the home page and the blog publisher.
export const organizationId = (siteUrl: (pathname: string) => string) => `${siteUrl("/")}#organization`;

// Home page only. No email, phone or address on purpose.
export function organizationJsonLd(siteUrl: (pathname: string) => string, linkedIn: string) {
  return {
    "@context": "https://schema.org", "@type": "Organization", "@id": organizationId(siteUrl),
    name: organizationName, url: siteUrl("/"),
    logo: { "@type": "ImageObject", url: siteUrl(organizationLogoPath), ...organizationLogoSize },
    sameAs: [linkedIn],
  };
}

// No SearchAction: the site has no search.
export function websiteJsonLd(siteUrl: (pathname: string) => string) {
  return { "@context": "https://schema.org", "@type": "WebSite", name: organizationName, url: siteUrl("/"), inLanguage: "es" };
}
