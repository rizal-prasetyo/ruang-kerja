import { addUser, listUsers } from "@/lib/db";
import { endpoint, json, parseUser, readObject } from "@/lib/work-request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  return endpoint(() => json(listUsers()));
}

export function POST(request: Request) {
  return endpoint(async () => json(addUser(parseUser(await readObject(request))), 201));
}
