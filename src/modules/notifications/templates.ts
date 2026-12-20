import { formatINR } from "@/lib/money";

export const escapeHtml = (s: unknown) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

export type TemplateName =
  | "ORDER_CONFIRMED"
  | "ORDER_SHIPPED"
  | "ORDER_DELIVERED"
  | "ORDER_CANCELLED"
  | "REFUND_PROCESSED"
  | "RETURN_UPDATE"
  | "ABANDONED_CART"
  | "BACK_IN_STOCK"
  | "CAMPAIGN";

type P = Record<string, unknown>;
export type Rendered = { subject: string; html: string; text: string };

function layout(
  title: string,
  bodyHtml: string,
  opts: { footer?: string; cta?: { label: string; url: string } } = {},
) {
  const cta = opts.cta
    ? `<p style="margin:28px 0"><a href="${escapeHtml(opts.cta.url)}" style="background:#031921;color:#FAF8F4;padding:12px 24px;border-radius:6px;text-decoration:none">${escapeHtml(opts.cta.label)}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#FAF8F4;font-family:Inter,Arial,sans-serif;color:#17222d"><div style="max-width:560px;margin:0 auto;padding:32px 24px"><p style="font-family:Georgia,serif;font-size:22px;color:#031921;margin:0 0 24px">HOUSE OF D'SEEHRA</p><h1 style="font-family:Georgia,serif;font-size:24px;color:#031921;margin:0 0 16px">${escapeHtml(title)}</h1>${bodyHtml}${cta}<hr style="border:none;border-top:1px solid #d3dfeb;margin:32px 0 16px"><p style="font-size:12px;color:#526273">${opts.footer ?? "Tradition, Reimagined."}</p></div></body></html>`;
}
const para = (s: string) =>
  `<p style="line-height:1.6;margin:0 0 12px">${escapeHtml(s)}</p>`;

export function renderEmail(
  t: TemplateName,
  p: P,
  ctx: { appUrl: string; unsubscribeUrl?: string },
): Rendered {
  const orderUrl = `${ctx.appUrl}/account/orders/${encodeURIComponent(String(p.orderNumber ?? ""))}`;
  const name = String(p.name ?? "there");
  const unsub = ctx.unsubscribeUrl
    ? `You are receiving this because you subscribed. <a href="${escapeHtml(ctx.unsubscribeUrl)}" style="color:#031921">Unsubscribe</a>`
    : undefined;

  switch (t) {
    case "ORDER_CONFIRMED":
      return {
        subject: `Order ${p.orderNumber} confirmed`,
        html: layout(
          `Thank you, ${name}`,
          para(
            `Your order ${p.orderNumber} is confirmed. Total ${formatINR(Number(p.total))}.`,
          ) +
            para(
              p.paymentMethod === "COD"
                ? "Please keep the amount ready for cash on delivery."
                : "We have received your payment.",
            ),
          { cta: { label: "View your order", url: orderUrl } },
        ),
        text: `Your order ${p.orderNumber} is confirmed. Total ${formatINR(Number(p.total))}. ${orderUrl}`,
      };
    case "ORDER_SHIPPED":
      return {
        subject: `Order ${p.orderNumber} is on its way`,
        html: layout(
          "Your order has shipped",
          para(`${p.carrier} AWB ${p.awb}.`) +
            para("You can follow it from your order page."),
          { cta: { label: "Track your order", url: orderUrl } },
        ),
        text: `Order ${p.orderNumber} shipped with ${p.carrier}, AWB ${p.awb}. ${orderUrl}`,
      };
    case "ORDER_DELIVERED":
      return {
        subject: `Order ${p.orderNumber} delivered`,
        html: layout(
          "Delivered",
          para("We hope you love it. Returns are accepted within 7 days of delivery."),
          { cta: { label: "View your order", url: orderUrl } },
        ),
        text: `Order ${p.orderNumber} was delivered. ${orderUrl}`,
      };
    case "ORDER_CANCELLED":
      return {
        subject: `Order ${p.orderNumber} cancelled`,
        html: layout(
          "Order cancelled",
          para(`Your order ${p.orderNumber} has been cancelled.`) +
            (p.refunded
              ? para(
                  `${formatINR(Number(p.refunded))} will be refunded to your original payment method.`,
                )
              : ""),
          { cta: { label: "View your order", url: orderUrl } },
        ),
        text: `Order ${p.orderNumber} was cancelled.`,
      };
    case "REFUND_PROCESSED":
      return {
        subject: `Refund for order ${p.orderNumber}`,
        html: layout(
          "Refund issued",
          para(
            `A refund of ${formatINR(Number(p.amount))} for order ${p.orderNumber} has been issued. It can take a few working days to reach your account.`,
          ),
          { cta: { label: "View your order", url: orderUrl } },
        ),
        text: `Refund of ${formatINR(Number(p.amount))} issued for order ${p.orderNumber}.`,
      };
    case "RETURN_UPDATE":
      return {
        subject: `Your return for ${p.orderNumber}`,
        html: layout(
          "Return update",
          para(`Your return request is now: ${String(p.status ?? "").toLowerCase()}.`) +
            (p.note ? para(`Note from us: ${p.note}`) : ""),
          { cta: { label: "View your order", url: orderUrl } },
        ),
        text: `Return for ${p.orderNumber}: ${p.status}.`,
      };
    case "ABANDONED_CART":
      return {
        subject: "You left something beautiful behind",
        html: layout(
          `Still thinking it over, ${name}?`,
          para("The pieces in your bag are waiting, but we cannot hold stock for long."),
          { cta: { label: "Return to your bag", url: `${ctx.appUrl}/cart` } },
        ),
        text: `Your bag is waiting: ${ctx.appUrl}/cart`,
      };
    case "BACK_IN_STOCK":
      return {
        subject: `${p.productName} is back in stock`,
        html: layout(
          "It is back",
          para(`${p.productName} (${p.size}, ${p.color}) is available again.`),
          {
            cta: {
              label: "Shop now",
              url: `${ctx.appUrl}/products/${encodeURIComponent(String(p.slug ?? ""))}`,
            },
          },
        ),
        text: `${p.productName} is back in stock: ${ctx.appUrl}/products/${p.slug}`,
      };
    case "CAMPAIGN": {
      const body = String(p.body ?? "")
        .split(/\n{2,}/)
        .map((x) => para(x.trim()))
        .join("");
      return {
        subject: String(p.subject ?? ""),
        html: layout(String(p.subject ?? ""), body, {
          footer: unsub,
          cta:
            p.ctaUrl && p.ctaLabel
              ? { label: String(p.ctaLabel), url: String(p.ctaUrl) }
              : undefined,
        }),
        text: `${p.body}\n\n${ctx.unsubscribeUrl ? `Unsubscribe: ${ctx.unsubscribeUrl}` : ""}`,
      };
    }
  }
}
