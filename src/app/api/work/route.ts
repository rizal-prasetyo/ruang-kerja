import { addWork, listWork } from "@/lib/db";
import { endpoint, json, parseWork, readObject } from "@/lib/work-request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  return endpoint(() => json(listWork()));
}

export function POST(request: Request) {
  return endpoint(async () => json(addWork(parseWork(await readObject(request))), 201));
}

