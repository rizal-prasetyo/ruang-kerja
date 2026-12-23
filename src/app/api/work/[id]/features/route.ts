import { addFeature } from "@/lib/db";
import { endpoint, json, missingWork, parseFeature, readObject } from "@/lib/work-request";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export function POST(request: Request, { params }: Context) {
  return endpoint(async () => {
    const { id } = await params;
    const work = addFeature(id, parseFeature(await readObject(request)));
    return work ? json(work, 201) : missingWork();
  });
}
