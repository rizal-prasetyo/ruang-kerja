import { deleteUser, editUser } from "@/lib/db";
import { endpoint, json, missingUser, parseUser, readObject, requireSameOrigin } from "@/lib/work-request";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export function PUT(request: Request, { params }: Context) {
  return endpoint(async () => {
    const { id } = await params;
    const user = editUser(id, parseUser(await readObject(request)));
    return user ? json(user) : missingUser();
  });
}

export function DELETE(request: Request, { params }: Context) {
  return endpoint(async () => {
    requireSameOrigin(request);
    const { id } = await params;
    return deleteUser(id)
      ? new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } })
      : missingUser();
  });
}
