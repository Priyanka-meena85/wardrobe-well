"use client";

export type PaymentIntent = {
  keyId: string;
  providerOrderId: string;
  amount: number;
  currency: "INR";
};
export type RazorpayResult = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayCtor = new (options: Record<string, unknown>) => { open(): void };
declare global {
  interface Window {
    Razorpay?: RazorpayCtor;
  }
}

let loading: Promise<void> | null = null;
function loadScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      reject(
        new Error(
          "Could not load the payment window. Check your connection and try again.",
        ),
      );
    };
    document.body.appendChild(s);
  });
  return loading;
}

/**
 * Opens Razorpay's hosted checkout (card, UPI and wallet details are typed into Razorpay's own
 * window, never into our page). Resolves with the signed result, or null if the customer closed it.
 * Written to Razorpay's documented checkout.js options; not yet exercised against a live account.
 */
export async function openRazorpay(
  intent: PaymentIntent,
  prefill: { name?: string; contact?: string },
): Promise<RazorpayResult | null> {
  await loadScript();
  return new Promise((resolve) => {
    const rzp = new window.Razorpay!({
      key: intent.keyId,
      order_id: intent.providerOrderId,
      amount: intent.amount,
      currency: intent.currency,
      name: "HOUSE OF D'SEEHRA",
      description: "Your order",
      prefill,
      theme: { color: "#113848" },
      handler: (r: RazorpayResult) => resolve(r),
      modal: { ondismiss: () => resolve(null) },
    });
    // A failed attempt does not close the window: the customer can retry inside it.
    rzp.open();
  });
}
