import { changeStatus, deleteWork, editWork } from "@/lib/db";
import { endpoint, json, missingWork, parseStatus, parseWork, readObject, requireSameOrigin } from "@/lib/work-request";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export function PUT(request: Request, { params }: Context) {
  return endpoint(async () => {
    const { id } = await params;
    const work = editWork(id, parseWork(await readObject(request)));
    return work ? json(work) : missingWork();
  });
}

export function PATCH(request: Request, { params }: Context) {
  return endpoint(async () => {
    const { id } = await params;
    const work = changeStatus(id, parseStatus(await readObject(request)));
    return work ? json(work) : missingWork();
  });
}

export function DELETE(request: Request, { params }: Context) {
  return endpoint(async () => {
    requireSameOrigin(request);
    const { id } = await params;
    return deleteWork(id)
      ? new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } })
      : missingWork();
  });
}

