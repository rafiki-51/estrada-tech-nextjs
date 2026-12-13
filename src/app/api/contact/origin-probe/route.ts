import { appConfig } from "@/lib/app-config";
import { ContactFailure, contactOriginProbe } from "@/lib/contact/server/policy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

export function POST(request: Request) {
  try {
    const id = contactOriginProbe(request, appConfig, process.env);
    return Response.json({ id }, { headers });
  } catch (error) {
    const status = error instanceof ContactFailure ? error.status : 503;
    const code = error instanceof ContactFailure ? error.code : "temporarily_unavailable";
    return Response.json({ error: code }, { status, headers });
  }
}
