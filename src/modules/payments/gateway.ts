import "server-only";
import { randomBytes } from "node:crypto";
import { getServerEnv } from "@/config/env";
import { AppError } from "@/lib/api/errors";

export type GatewayRefund = { providerRefundId: string; status: "PROCESSED" | "PENDING" };

export interface PaymentGateway {
  readonly name: "RAZORPAY" | "MOCK";
  /** Public key id the browser needs to open checkout. */
  readonly publicKeyId: string;
  /** Secret used to verify checkout signatures. */
  readonly signingSecret: string;
  createOrder(input: {
    amount: number;
    receipt: string;
  }): Promise<{ providerOrderId: string }>;
  refund(input: {
    providerPaymentId: string;
    amount: number;
    receipt: string;
  }): Promise<GatewayRefund>;
}

/* ---- Razorpay (REST). Written to the public API docs; not yet exercised against a live account. ---- */
class RazorpayGateway implements PaymentGateway {
  readonly name = "RAZORPAY" as const;
  constructor(
    readonly publicKeyId: string,
    private readonly keySecret: string,
  ) {}
  get signingSecret() {
    return this.keySecret;
  }
  private async call(path: string, body: unknown) {
    const res = await fetch(`https://api.razorpay.com/v1${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${this.publicKeyId}:${this.keySecret}`).toString("base64")}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    const json = (await res.json().catch(() => ({}))) as {
      error?: { description?: string };
    } & Record<string, unknown>;
    if (!res.ok)
      throw new AppError(
        "INTERNAL_ERROR",
        "The payment provider rejected the request",
        json.error?.description,
      );
    return json;
  }
  async createOrder({ amount, receipt }: { amount: number; receipt: string }) {
    const r = await this.call("/orders", { amount, currency: "INR", receipt });
    return { providerOrderId: String(r.id) };
  }
  async refund({
    providerPaymentId,
    amount,
    receipt,
  }: {
    providerPaymentId: string;
    amount: number;
    receipt: string;
  }) {
    const r = await this.call(
      `/payments/${encodeURIComponent(providerPaymentId)}/refund`,
      { amount, speed: "normal", receipt },
    );
    return {
      providerRefundId: String(r.id),
      status: r.status === "processed" ? ("PROCESSED" as const) : ("PENDING" as const),
    };
  }
}

/* ---- Mock: local testing only ---- */
export class MockGateway implements PaymentGateway {
  readonly name = "MOCK" as const;
  readonly publicKeyId = "rzp_test_mock";
  readonly signingSecret = "mock-signing-secret";
  orders: { amount: number; receipt: string; id: string }[] = [];
  refunds: { providerPaymentId: string; amount: number; receipt: string }[] = [];
  failRefunds = false;
  async createOrder(input: { amount: number; receipt: string }) {
    const id = `order_mock_${randomBytes(6).toString("hex")}`;
    this.orders.push({ ...input, id });
    return { providerOrderId: id };
  }
  async refund(input: { providerPaymentId: string; amount: number; receipt: string }) {
    if (this.failRefunds) throw new AppError("INTERNAL_ERROR", "Mock refund failure");
    this.refunds.push(input);
    return {
      providerRefundId: `rfnd_mock_${randomBytes(6).toString("hex")}`,
      status: "PROCESSED" as const,
    };
  }
}

let override: PaymentGateway | null | undefined;
let mockSingleton: MockGateway | undefined;
/** Tests inject their own gateway. Pass undefined to go back to environment selection. */
export function setPaymentGatewayForTests(g: PaymentGateway | null | undefined) {
  override = g;
}

const isLocal = (url: string) => {
  try {
    return ["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname);
  } catch {
    return false;
  }
};

/** The gateway in use, or null when online payment is not configured. */
export function getPaymentGateway(): PaymentGateway | null {
  if (override !== undefined) return override;
  const env = getServerEnv();
  if (env.PAYMENT_GATEWAY === "mock") {
    if (!isLocal(env.NEXT_PUBLIC_APP_URL)) return null; // refuse on any real host
    return (mockSingleton ??= new MockGateway());
  }
  if (env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET) {
    return new RazorpayGateway(env.RAZORPAY_KEY_ID, env.RAZORPAY_KEY_SECRET);
  }
  return null;
}

export function requirePaymentGateway(): PaymentGateway {
  const g = getPaymentGateway();
  if (!g) throw new AppError("CONFLICT", "Online payment is not available right now");
  return g;
}
