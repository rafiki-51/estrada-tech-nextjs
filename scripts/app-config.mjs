export const productionOrigin = "https://estradatechsolutions.com";

function reject(message) { throw new Error(`Configuración de aplicación: ${message}`); }

export function resolveConfig(env) {
  const vercel = env.VERCEL !== undefined || env.VERCEL_ENV !== undefined;
  if (vercel && !["production", "preview"].includes(env.VERCEL_ENV)) reject("contexto Vercel no reconocido");
  const appEnv = env.APP_ENV ?? (vercel ? (env.VERCEL_ENV === "production" ? "prd" : "dev") : undefined);
  const profile = env.APP_BUILD_PROFILE ?? (vercel ? "public" : undefined);
  if (!["local", "dev", "prd"].includes(appEnv)) reject("APP_ENV debe ser local, dev o prd");
  if (!["review", "public"].includes(profile)) reject("APP_BUILD_PROFILE debe ser review o public");
  if (appEnv === "prd" && profile !== "public") reject("PRD solo admite public");
  if (vercel && (profile !== "public" || appEnv !== (env.VERCEL_ENV === "production" ? "prd" : "dev"))) reject("combinación Vercel incompatible");
  const originInput = env.APP_ORIGIN ?? (vercel ? (appEnv === "prd" ? productionOrigin : env.VERCEL_URL ? `https://${env.VERCEL_URL}` : undefined) : undefined);
  let url;
  try { url = new URL(originInput); } catch { reject("APP_ORIGIN debe ser un origen absoluto"); }
  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash || !["https:", "http:"].includes(url.protocol)) reject("APP_ORIGIN no admite credenciales, rutas, query ni fragmentos");
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (appEnv === "local" ? !loopback : url.protocol !== "https:" || loopback) reject("origen incompatible con el ambiente");
  if (appEnv === "prd" && url.origin !== productionOrigin) reject("PRD exige el dominio corporativo aprobado");
  if (appEnv !== "prd" && url.origin === productionOrigin) reject("el origen productivo está reservado para PRD");
  return Object.freeze({ schemaVersion: 1, appEnv, profile, origin: url.origin, indexable: appEnv === "prd" && profile === "public", vercel });
}

export function assertCoherent(manifest, config) {
  for (const key of ["schemaVersion", "appEnv", "profile", "origin", "indexable", "vercel"]) {
    if (manifest[key] !== config[key]) reject(`el artefacto no coincide con ${key}; se requiere otra compilación`);
  }
}
