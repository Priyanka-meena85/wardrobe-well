import { ok } from "@/lib/api/response";
import { route } from "@/lib/api/handler";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { signContentUpload } from "@/lib/media/cloudinary.server";

/** Returns a short-lived signature for a direct browser upload into the CMS content folder. */
export const POST = route(async () => {
  await requireApiStaff("content.write");
  return ok(signContentUpload());
});
