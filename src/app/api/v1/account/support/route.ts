import { z } from "zod";
import { route } from "@/lib/api/handler";
import { created, ok, readJson } from "@/lib/api/response";
import { connectToDatabase } from "@/lib/db/mongoose";
import { SupportTicketModel } from "@/models";
import { requireApiUser } from "@/modules/auth/api-guards";
import { toObjectId } from "@/modules/catalogue/catalogue.service";

const ticketSchema = z.object({
  orderNumber: z.string().trim().max(40).optional(),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(2000),
});

export const GET = route(async () => {
  const user = await requireApiUser();
  await connectToDatabase();
  const rows = await SupportTicketModel.find({ userId: toObjectId(user.id) })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  return ok(
    rows.map((r) => ({
      id: String(r._id),
      orderNumber: r.orderNumber,
      subject: r.subject,
      message: r.message,
      status: r.status,
      staffReply: r.staffReply,
      createdAt: (r as unknown as { createdAt: Date }).createdAt,
    })),
  );
});

export const POST = route(async (request) => {
  const user = await requireApiUser();
  const input = ticketSchema.parse(await readJson(request));
  await connectToDatabase();
  const doc = await SupportTicketModel.create({
    userId: toObjectId(user.id),
    ...input,
  });
  return created({ id: String(doc._id) }, "Support request submitted");
});
