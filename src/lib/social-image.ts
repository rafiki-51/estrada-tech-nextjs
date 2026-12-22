// Site-wide social image (approved asset: src/app/opengraph-image.png, 1200x630).
// Next merges metadata shallowly, so a page that defines its own `openGraph` or
// `twitter` REPLACES the image the root segment inherited from the file
// convention. Every such page therefore passes these descriptors explicitly
// (the pattern the Next guide recommends: share `images` through a variable).
// The route of a root-level opengraph-image file has no hash suffix: it is
// served at /opengraph-image.png.
export const socialImagePath = "/opengraph-image.png";
export const socialImageSize = { width: 1200, height: 630 } as const;
// Keep identical to src/app/opengraph-image.alt.txt (checked by tests/social-image.test.mjs).
export const socialImageAlt = "Estrada Engineering: ingeniería aplicada a los retos de tu negocio";

export const organizationLogoPath = "/logo-512.png";
export const organizationLogoSize = { width: 512, height: 512 } as const;

export function socialImage(siteUrl: (pathname: string) => string) {
  return { url: siteUrl(socialImagePath), ...socialImageSize, alt: socialImageAlt };
}
