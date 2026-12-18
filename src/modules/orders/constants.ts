export const ORDER_STATUSES = [
  "PENDING_PAYMENT", // online order created, waiting for the gateway
  "PENDING_VERIFICATION", // COD order waiting for the customer's OTP
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = [
  "PENDING",
  "PAID",
  "FAILED",
  "PARTIALLY_REFUNDED",
  "REFUNDED",
  "COD_DUE",
  "COD_COLLECTED",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** Staff-driven moves after confirmation. Cancellation has its own rules. */
export const FULFILMENT_TRANSITIONS: Partial<
  Record<OrderStatus, readonly OrderStatus[]>
> = {
  CONFIRMED: ["PROCESSING"],
  PROCESSING: ["SHIPPED"],
  SHIPPED: ["DELIVERED"],
};

/** A customer or staff member may cancel only before the parcel leaves. */
export const CANCELLABLE: readonly OrderStatus[] = [
  "PENDING_PAYMENT",
  "PENDING_VERIFICATION",
  "CONFIRMED",
  "PROCESSING",
];

export const RETURN_STATUSES = [
  "REQUESTED",
  "APPROVED",
  "REJECTED",
  "RECEIVED",
  "REFUNDED",
] as const;
export type ReturnStatus = (typeof RETURN_STATUSES)[number];

export const RETURN_REASONS = [
  "WRONG_SIZE",
  "DEFECTIVE",
  "NOT_AS_DESCRIBED",
  "CHANGED_MIND",
  "OTHER",
] as const;

export const SHIPMENT_STATUSES = [
  "CREATED",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "RTO",
] as const;
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

export const ORDER_POLICY = {
  /** Unpaid online orders are cancelled and stock released after this. */
  paymentWindowMinutes: 30,
  /** Returns accepted this many days after delivery. */
  returnWindowDays: 7,
  codOtpMinutes: 10,
  codOtpMaxAttempts: 5,
  codOtpMaxSends: 3,
  codOtpResendSeconds: 60,
} as const;

export const STATE_NAMES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
] as const;
