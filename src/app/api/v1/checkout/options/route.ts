import { route } from "@/lib/api/handler";
import { ok } from "@/lib/api/response";
import { getPaymentGateway } from "@/modules/payments/gateway";
import { isCodAvailable } from "@/modules/payments/notifier";

/** Which payment methods can actually be used right now (never offer what would fail). */
export const GET = route(async () =>
  ok({ online: getPaymentGateway() !== null, cod: isCodAvailable() }),
);
