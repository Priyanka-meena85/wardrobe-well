import { z } from "zod";
import { AppError } from "@/lib/api/errors";
import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { rateLimit } from "@/lib/rate-limit";
import { draftProductCopy } from "@/modules/ai/stylist.service";
import { requireApiStaff } from "@/modules/auth/api-guards";

const schema = z.object({
  name: z.string().trim().min(2).max(160),
  fabric: z.string().trim().max(80).optional(),
  workType: z.string().trim().max(80).optional(),
  occasion: z.array(z.string().trim().max(40)).max(10).optional(),
  notes: z.string().trim().max(500).optional(),
});

/** A draft only: the editor reviews it and saves it through the normal product form. */
export const POST = route(async (request) => {
  const staff = await requireApiStaff("catalogue.write");
  await rateLimit(`copy:${staff.id}`, 30, 3600);
  const draft = await draftProductCopy(schema.parse(await readJson(request)));
  if (!draft)
    throw new AppError(
      "CONFLICT",
      "AI drafting is not configured or returned nothing usable",
    );
  return ok(draft);
});
