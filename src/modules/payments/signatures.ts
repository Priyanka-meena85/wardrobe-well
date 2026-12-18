import { createHmac, timingSafeEqual } from "node:crypto";

function safeHexEqual(a: string, b: string) {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Razorpay Checkout: HMAC-SHA256 of "<order_id>|<payment_id>" with the key secret. */
export function checkoutSignature(
  providerOrderId: string,
  providerPaymentId: string,
  secret: string,
) {
  return createHmac("sha256", secret)
    .update(`${providerOrderId}|${providerPaymentId}`)
    .digest("hex");
}
export function verifyCheckoutSignature(
  providerOrderId: string,
  providerPaymentId: string,
  signature: string,
  secret: string,
) {
  return safeHexEqual(
    checkoutSignature(providerOrderId, providerPaymentId, secret),
    signature,
  );
}

/** Razorpay webhooks: HMAC-SHA256 of the exact raw request body with the webhook secret. */
export function webhookSignature(rawBody: string, secret: string) {
  return createHmac("sha256", secret).update(rawBody).digest("hex");
}
export function verifyWebhookSignature(
  rawBody: string,
  signature: string,
  secret: string,
) {
  return safeHexEqual(webhookSignature(rawBody, secret), signature);
}
