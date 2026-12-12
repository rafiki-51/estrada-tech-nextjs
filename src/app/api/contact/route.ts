import { appConfig } from "@/lib/app-config";
import { contactStatus, receiveContact } from "@/lib/contact/server/handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() { return contactStatus(appConfig, process.env); }
export async function POST(request: Request) { return receiveContact(request, appConfig, process.env); }
