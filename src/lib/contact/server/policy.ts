import "server-only";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";

export class ContactFailure extends Error {
  constructor(public status: number, public code: string, public retryAfter?: number) {
    super(code);
  }
}

export type ContactConfig = { mode: "emulator" | "firestore"; projectId: string; origin: string; hmacKey: string; emulatorHost?: string };
type App = { appEnv: string; profile: string; origin: string; vercel: boolean };
export const cloudContactOrigin = "https://estrada-engineering-dev-97813242603.us-east1.run.app";
const cloudContactOrigins = new Map([
  ["estrada-engineering-dev-97813242603.us-east1.run.app", cloudContactOrigin],
  ["estrada-engineering-dev-wnjpeif3vq-ue.a.run.app", "https://estrada-engineering-dev-wnjpeif3vq-ue.a.run.app"],
]);
const authenticatedProxyOrigin = "http://127.0.0.1:3183";

export function contactOriginProbe(request: Request, app: App, env: NodeJS.ProcessEnv): string {
  // Cloud Run IAM authenticates access before the request reaches this route.
  if (app.appEnv !== "dev" || app.profile !== "review" || app.origin !== cloudContactOrigin ||
      app.vercel || env.VERCEL !== undefined || env.VERCEL_ENV !== undefined ||
      env.K_SERVICE !== "estrada-engineering-dev") {
    throw new ContactFailure(404, "unavailable");
  }
  const hmacKey = env.CONTACT_ORIGIN_PROBE_KEY ?? "";
  if (!/^[A-Za-z0-9+/]{43}=$/.test(hmacKey)) {
    throw new ContactFailure(404, "unavailable");
  }
  return contactOriginIdentifier(request, {
    mode: "firestore",
    projectId: "estrada-engineering-dev",
    origin: cloudContactOrigin,
    hmacKey,
  }, "contact-origin-probe-v1:cloud-run-direct");
}

// Pinned topology: direct run.app ingress, mandatory Cloud Run IAM, exactly one
// trusted platform hop. Google sample PR #3586 uses trust proxy = 1. Never use
// the first XFF entry, a client-selected hop count or an unsigned identity JWT.
// This selector must not be reused behind an LB/CDN/custom ingress without review.
export function cloudRunClientAddress(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (!forwarded || forwarded.length > 1024) throw new ContactFailure(503, "cloud_origin_unverified");
  const entries = forwarded.split(",");
  if (entries.length > 32) throw new ContactFailure(503, "cloud_origin_unverified");
  const address = entries[entries.length - 1].trim();
  const family = isIP(address);
  if (!family || address.includes("%")) throw new ContactFailure(503, "cloud_origin_unverified");
  if (family === 4) return address;
  const canonical = new URL(`http://[${address}]/`).hostname.slice(1, -1);
  // IPv4-mapped IPv6 and IPv4 must share the same limit bucket.
  const mapped = /^::ffff:([a-f0-9]{1,4}):([a-f0-9]{1,4})$/.exec(canonical);
  if (!mapped) return canonical;
  const high = parseInt(mapped[1], 16), low = parseInt(mapped[2], 16);
  return `${high >>> 8}.${high & 255}.${low >>> 8}.${low & 255}`;
}

// No SDK construction, credential discovery or cloud fallback before this gate.
export function contactConfig(app: App, env: NodeJS.ProcessEnv): ContactConfig {
  if (app.profile !== "review" || app.vercel || env.VERCEL !== undefined || env.VERCEL_ENV !== undefined) throw new ContactFailure(404, "unavailable");
  if (app.appEnv === "local" && env.CONTACT_BACKEND === "emulator") {
    const host = env.FIRESTORE_EMULATOR_HOST;
    if (!host || !/^127\.0\.0\.1:[1-9][0-9]{0,4}$/.test(host) || Number(host.split(":")[1]) > 65535) throw new ContactFailure(503, "emulator_required");
    if (env.CONTACT_FIRESTORE_PROJECT !== "demo-estrada-contact") throw new ContactFailure(503, "emulator_required");
    if (!/^[A-Za-z0-9+/]{43}=$/.test(env.CONTACT_HMAC_KEY ?? "")) throw new ContactFailure(503, "configuration_unavailable");
    return { mode: "emulator", projectId: "demo-estrada-contact", origin: app.origin, emulatorHost: host, hmacKey: env.CONTACT_HMAC_KEY! };
  }
  if (app.appEnv === "dev" && env.CONTACT_BACKEND === "firestore") {
    if (env.FIRESTORE_EMULATOR_HOST || env.GOOGLE_APPLICATION_CREDENTIALS || env.GOOGLE_IMPERSONATE_SERVICE_ACCOUNT || env.CONTACT_FIRESTORE_PROJECT !== "estrada-engineering-dev" || env.K_SERVICE !== "estrada-engineering-dev") throw new ContactFailure(503, "configuration_unavailable");
    // Selector/topology are prepared and unit-tested below. Intake remains closed:
    // remote deny-all publication and platform spoofing probes must pass before
    // a separately approved activation; no trust-header env bypass is provided.
    throw new ContactFailure(503, "cloud_origin_unverified");
  }
  throw new ContactFailure(503, "unavailable");
}

export function trustedContactOrigin(request: Request, config: ContactConfig): string {
  return contactOriginIdentifier(request, config, "contact-origin-v1:cloud-run-direct");
}

function contactOriginIdentifier(request: Request, config: ContactConfig, cloudScope: string): string {
  const origin = request.headers.get("origin");
  const requestHost = request.headers.get("host");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") throw new ContactFailure(403, "origin_rejected");
  if (config.mode === "firestore") {
    if (config.origin !== cloudContactOrigin || config.projectId !== "estrada-engineering-dev") throw new ContactFailure(503, "cloud_origin_unverified");
    const serviceOrigin = requestHost === null ? undefined : cloudContactOrigins.get(requestHost);
    if (!serviceOrigin || (origin !== serviceOrigin && origin !== authenticatedProxyOrigin)) {
      throw new ContactFailure(403, "origin_rejected");
    }
    const address = cloudRunClientAddress(request.headers);
    return createHmac("sha256", config.hmacKey).update(`${cloudScope}:${address}`).digest("hex");
  }
  const localOrigin = new URL(config.origin);
  if (origin !== config.origin || (requestHost ?? new URL(request.url).host) !== localOrigin.host) {
    throw new ContactFailure(403, "origin_rejected");
  }
  if (!["127.0.0.1", "localhost", "[::1]"].includes(localOrigin.hostname)) throw new ContactFailure(503, "emulator_required");
  // The approved local launcher binds to loopback. All local callers share one
  // conservative bucket; forwarded headers never select a different identity.
  return createHmac("sha256", config.hmacKey).update("contact-origin-v1:loopback").digest("hex");
}

export function emulatorEndpoint(host: string): { host: string; port: number } {
  const [hostname, port] = host.split(":");
  if (isIP(hostname) !== 4 || hostname !== "127.0.0.1" || !Number.isInteger(Number(port)) || Number(port) < 1 || Number(port) > 65535) throw new ContactFailure(503, "emulator_required");
  return { host: hostname, port: Number(port) };
}
