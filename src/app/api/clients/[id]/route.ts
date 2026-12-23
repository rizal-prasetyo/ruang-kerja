import { deleteClient, editClient } from "@/lib/db";
import { endpoint, json, missingClient, parseClient, readObject, requireSameOrigin } from "@/lib/work-request";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export function PUT(request: Request, { params }: Context) {
  return endpoint(async () => {
    const { id } = await params;
    const client = editClient(id, parseClient(await readObject(request)));
    return client ? json(client) : missingClient();
  });
}

export function DELETE(request: Request, { params }: Context) {
  return endpoint(async () => {
    requireSameOrigin(request);
    const { id } = await params;
    return deleteClient(id)
      ? new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } })
      : missingClient();
  });
}
