import { z } from "zod";
import { AppError } from "@/lib/api/errors";
import { route } from "@/lib/api/handler";
import { ok, readJson } from "@/lib/api/response";
import { connectToDatabase } from "@/lib/db/mongoose";
import { SupportTicketModel } from "@/models";
import { requireApiStaff } from "@/modules/auth/api-guards";
import { toObjectId } from "@/modules/catalogue/catalogue.service";

const replySchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED"]),
  staffReply: z.string().trim().max(2000).optional(),
});

export const PATCH = route<RouteContext<"/api/v1/admin/support/[id]">>(
  async (request, { params }) => {
    await requireApiStaff("customers.write");
    const { id } = await params;
    const data = replySchema.parse(await readJson(request));
    await connectToDatabase();
    const updated = await SupportTicketModel.findByIdAndUpdate(
      toObjectId(id),
      { $set: data },
      { returnDocument: "after" },
    ).lean();
    if (!updated) throw new AppError("NOT_FOUND", "Support ticket not found");
    return ok({ id }, "Ticket updated");
  },
);
