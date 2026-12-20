import "server-only";
import { z } from "zod";
import { contactSchema, privacyVersionSchema } from "../schema";
import { ContactFailure, contactConfig, trustedContactOrigin } from "./policy";
import { contactFirestore, persistContact, recordContactAttempt } from "./store";

const bodySchema = z.strictObject({ values: contactSchema, privacyVersion: privacyVersionSchema, source: z.enum(["home", "service", "portfolio"]).optional() });
const MAX_BODY = 32 * 1024;
const keyPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type App = Parameters<typeof contactConfig>[0];
const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
function response(body: unknown, status: number, retryAfter?: number) {
  return Response.json(body, { status, headers: { ...headers, ...(retryAfter ? { "Retry-After": String(retryAfter) } : {}) } });
}
async function boundedJSON(request: Request) {
  if (request.headers.get("content-encoding") && request.headers.get("content-encoding") !== "identity") throw new ContactFailure(415, "unsupported_media_type");
  if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get("content-type") ?? "")) throw new ContactFailure(415, "unsupported_media_type");
  const declared = request.headers.get("content-length");
  if (declared && (!/^\d+$/.test(declared) || Number(declared) > MAX_BODY)) throw new ContactFailure(413, "payload_too_large");
  if (!request.body) throw new ContactFailure(400, "invalid_json");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  const deadline = Date.now() + 5000;
  try {
    for (;;) {
      let timeout: ReturnType<typeof setTimeout> | undefined;
      const result = await Promise.race([
        reader.read(),
        new Promise<never>((_, reject) => { timeout = setTimeout(() => reject(new ContactFailure(408, "request_timeout")), Math.max(1, deadline - Date.now())); }),
      ]).finally(() => clearTimeout(timeout));
      if (result.done) break;
      size += result.value.byteLength;
      if (size > MAX_BODY) throw new ContactFailure(413, "payload_too_large");
      chunks.push(result.value);
    }
    try { return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks))); }
    catch { throw new ContactFailure(400, "invalid_json"); }
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
}

export async function contactStatus(app: App, env: NodeJS.ProcessEnv) {
  try { contactConfig(app, env); return response({ enabled: true, mode: "test" }, 200); }
  catch (error) { return response({ enabled: false }, error instanceof ContactFailure && error.status === 404 ? 404 : 503); }
}

export async function receiveContact(request: Request, app: App, env: NodeJS.ProcessEnv) {
  try {
    const config = contactConfig(app, env);
    const origin = trustedContactOrigin(request, config);
    const db = contactFirestore(config);
    await recordContactAttempt(db, origin);
    const key = request.headers.get("idempotency-key") ?? "";
    if (!keyPattern.test(key)) throw new ContactFailure(400, "invalid_idempotency_key");
    const raw = await boundedJSON(request);
    const normalized = JSON.parse(JSON.stringify(raw), (_, value) => typeof value === "string" ? value.normalize("NFC").replace(/\r\n?/g, "\n") : value);
    const parsed = bodySchema.safeParse(normalized);
    if (!parsed.success) throw new ContactFailure(422, "invalid_fields");
    const result = await persistContact(db, parsed.data.values, parsed.data.source, parsed.data.privacyVersion, key, origin, config.hmacKey, undefined, undefined, config.queueNotifications);
    // The notification state is internal and is never part of the public contract.
    return response({ reference: result.reference, mode: "test" }, result.duplicate ? 200 : 201);
  } catch (error) {
    if (error instanceof ContactFailure) return response({ error: error.code }, error.status, error.retryAfter);
    // Never return/log SDK errors, payloads, headers, IPs or credentials.
    return response({ error: "temporarily_unavailable" }, 503, 30);
  }
}
