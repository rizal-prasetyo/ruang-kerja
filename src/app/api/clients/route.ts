import { addClient, listClients } from "@/lib/db";
import { endpoint, json, parseClient, readObject } from "@/lib/work-request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  return endpoint(() => json(listClients()));
}

export function POST(request: Request) {
  return endpoint(async () => json(addClient(parseClient(await readObject(request))), 201));
}
