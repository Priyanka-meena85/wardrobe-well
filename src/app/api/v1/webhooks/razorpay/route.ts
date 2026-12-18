import { connection } from "next/server";
import { failure, ok } from "@/lib/api/response";
import { handleRazorpayWebhook } from "@/modules/payments/payment.service";

/**
 * Razorpay calls this server-to-server. No cookies, no Origin check: the HMAC signature over the
 * exact raw body is the authentication. The body is read as text so the bytes are untouched.
 */
export async function POST(request: Request) {
  await connection();
  try {
    const raw = await request.text();
    const result = await handleRazorpayWebhook(
      raw,
      request.headers.get("x-razorpay-signature"),
      request.headers.get("x-razorpay-event-id"),
    );
    return ok(result, "Received");
  } catch (error) {
    return failure(error);
  }
}
