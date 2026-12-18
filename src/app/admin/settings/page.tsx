import type { Metadata } from "next";
import { Suspense } from "react";
import { SupportTicketsManager } from "@/components/admin/support-tickets";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { siteConfig } from "@/config/site";
import { connectToDatabase } from "@/lib/db/mongoose";
import { formatINR } from "@/lib/money";
import { SupportTicketModel, UserModel } from "@/models";
import { requireStaff } from "@/modules/auth/dal";
import { hasPermission } from "@/modules/auth/permissions";
import { PRICING } from "@/modules/pricing/constants";

export const metadata: Metadata = { title: "Settings & Support" };

async function SettingsContent() {
  const staff = await requireStaff("admin.access", "/admin/settings");
  await connectToDatabase();
  const tickets = await SupportTicketModel.find()
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();
  const users = await UserModel.find(
    { _id: { $in: tickets.map((t) => t.userId) } },
    { email: 1 },
  ).lean();
  const emailById = new Map(users.map((u) => [String(u._id), u.email]));

  const integrations = [
    { name: "MongoDB", configured: Boolean(process.env.MONGODB_URI) },
    { name: "Cloudinary Media", configured: Boolean(process.env.CLOUDINARY_URL) },
    {
      name: "Razorpay Payments",
      configured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    },
    { name: "Resend Email", configured: Boolean(process.env.RESEND_API_KEY) },
    {
      name: "WhatsApp Cloud API",
      configured: Boolean(
        process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID,
      ),
    },
    {
      name: "AI Stylist LLM",
      configured: Boolean(
        process.env.ANTHROPIC_API_KEY ||
        process.env.OPENAI_API_KEY ||
        process.env.GEMINI_API_KEY ||
        process.env.OLLAMA_API_KEY,
      ),
    },
  ];

  return (
    <div className="space-y-10">
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="border-line bg-surface space-y-3 rounded-lg border p-5 text-sm">
          <h2 className="font-heading text-wine text-xl">
            Storefront &amp; Pricing Rules
          </h2>
          <dl className="space-y-2">
            <div className="flex justify-between">
              <dt className="text-ink-muted">Brand name</dt>
              <dd className="font-medium">{siteConfig.name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Support email</dt>
              <dd>{siteConfig.supportEmail}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Free shipping threshold</dt>
              <dd>{formatINR(PRICING.freeShippingThreshold)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Standard shipping fee</dt>
              <dd>{formatINR(PRICING.flatShipping)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">COD maximum order value</dt>
              <dd>{formatINR(PRICING.codMaxOrderValue)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Seller GST origin state</dt>
              <dd>{process.env.SELLER_STATE || "Rajasthan"}</dd>
            </div>
          </dl>
        </section>

        <section className="border-line bg-surface space-y-3 rounded-lg border p-5 text-sm">
          <h2 className="font-heading text-wine text-xl">Integration Readiness</h2>
          <ul className="divide-line divide-y">
            {integrations.map((i) => (
              <li key={i.name} className="flex items-center justify-between py-2">
                <span>{i.name}</span>
                <Badge tone={i.configured ? "success" : "neutral"}>
                  {i.configured ? "Configured" : "Not configured"}
                </Badge>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="space-y-4">
        <h2 className="font-heading text-wine text-2xl">Customer Support Tickets</h2>
        <SupportTicketsManager
          canWrite={hasPermission(staff.permissions, "customers.write")}
          tickets={tickets.map((t) => ({
            id: String(t._id),
            customerEmail: emailById.get(String(t.userId)) ?? "Customer",
            orderNumber: t.orderNumber ?? undefined,
            subject: t.subject,
            message: t.message,
            status: t.status,
            staffReply: t.staffReply ?? undefined,
          }))}
        />
      </section>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <>
      <h1 className="font-display text-wine mb-6 text-4xl">Settings &amp; Client Care</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <SettingsContent />
      </Suspense>
    </>
  );
}
