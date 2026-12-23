import { deleteFeature, patchFeature } from "@/lib/db";
import { endpoint, json, missingFeature, parseFeaturePatch, readObject, requireSameOrigin } from "@/lib/work-request";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string; featureId: string }> };

export function PATCH(request: Request, { params }: Context) {
  return endpoint(async () => {
    const { id, featureId } = await params;
    const work = patchFeature(id, featureId, parseFeaturePatch(await readObject(request)));
    return work ? json(work) : missingFeature();
  });
}

export function DELETE(request: Request, { params }: Context) {
  return endpoint(async () => {
    requireSameOrigin(request);
    const { id, featureId } = await params;
    const work = deleteFeature(id, featureId);
    return work ? json(work) : missingFeature();
  });
}
