import { PATCH } from "../route";

/** sendBeacon can only POST; reuse the autosave handler. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return PATCH(req, ctx);
}
