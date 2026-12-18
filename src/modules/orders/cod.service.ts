import "server-only";
import { createHmac, randomInt } from "node:crypto";
import { getServerEnv } from "@/config/env";
import { AppError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import { CodChallengeModel, OrderModel, type Order } from "@/models";
import { toObjectId } from "@/modules/catalogue/catalogue.service";
import { safeEqual } from "@/modules/auth/session-token";
import { getOtpNotifier } from "@/modules/payments/notifier";
import { ORDER_POLICY } from "./constants";

const hashOtp = (orderId: string, code: string) =>
  createHmac("sha256", getServerEnv().AUTH_SECRET)
    .update(`cod:${orderId}:${code}`)
    .digest("hex");

const newCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

/** Send the first code. Called when a COD order is placed. */
export async function startCodVerification(order: Order) {
  await connectToDatabase();
  const notifier = getOtpNotifier();
  if (!notifier)
    throw new AppError("CONFLICT", "Cash on delivery is not available right now");
  const code = newCode();
  const now = new Date();
  await CodChallengeModel.updateOne(
    { orderId: order._id },
    {
      $set: {
        otpHash: hashOtp(String(order._id), code),
        expiresAt: new Date(now.getTime() + ORDER_POLICY.codOtpMinutes * 60_000),
        attempts: 0,
        sendCount: 1,
        lastSentAt: now,
      },
    },
    { upsert: true },
  );
  await notifier.sendOtp(order.shippingAddress.phone!, code);
}

export async function resendCodCode(userId: string, orderNumber: string) {
  await connectToDatabase();
  const order = await OrderModel.findOne({
    orderNumber,
    userId: toObjectId(userId),
    status: "PENDING_VERIFICATION",
  }).lean();
  if (!order) throw new AppError("NOT_FOUND", "Order not found");
  const notifier = getOtpNotifier();
  if (!notifier)
    throw new AppError("CONFLICT", "Cash on delivery is not available right now");
  const now = new Date();
  const code = newCode();
  // One conditional update enforces the cooldown and the send cap even under rapid clicks.
  const r = await CodChallengeModel.findOneAndUpdate(
    {
      orderId: order._id,
      sendCount: { $lt: ORDER_POLICY.codOtpMaxSends },
      lastSentAt: {
        $lte: new Date(now.getTime() - ORDER_POLICY.codOtpResendSeconds * 1000),
      },
    },
    {
      $set: {
        otpHash: hashOtp(String(order._id), code),
        expiresAt: new Date(now.getTime() + ORDER_POLICY.codOtpMinutes * 60_000),
        attempts: 0,
        lastSentAt: now,
      },
      $inc: { sendCount: 1 },
    },
  ).lean();
  if (!r)
    throw new AppError(
      "RATE_LIMITED",
      "Please wait a minute before asking for another code, or contact support",
    );
  await notifier.sendOtp(order.shippingAddress.phone!, code);
}

/** Check the code. Returns the order id on success; confirmation happens in the caller. */
export async function checkCodCode(
  userId: string,
  orderNumber: string,
  code: string,
  now = new Date(),
) {
  await connectToDatabase();
  const order = await OrderModel.findOne({
    orderNumber,
    userId: toObjectId(userId),
  }).lean();
  if (!order) throw new AppError("NOT_FOUND", "Order not found");
  if (order.status !== "PENDING_VERIFICATION") {
    if (order.status === "CONFIRMED")
      return { orderId: String(order._id), alreadyConfirmed: true };
    throw new AppError("CONFLICT", "This order can no longer be confirmed");
  }
  // Count the attempt first (atomically), so guessing cannot outrun the limit.
  const ch = await CodChallengeModel.findOneAndUpdate(
    {
      orderId: order._id,
      attempts: { $lt: ORDER_POLICY.codOtpMaxAttempts },
      expiresAt: { $gt: now },
    },
    { $inc: { attempts: 1 } },
    { returnDocument: "after" },
  ).lean();
  if (!ch)
    throw new AppError(
      "VALIDATION_ERROR",
      "That code has expired or too many tries were used. Ask for a new code",
    );
  if (!safeEqual(ch.otpHash, hashOtp(String(order._id), code))) {
    const left = ORDER_POLICY.codOtpMaxAttempts - ch.attempts;
    throw new AppError(
      "VALIDATION_ERROR",
      left > 0
        ? `Incorrect code. ${left} tries left`
        : "Incorrect code. Ask for a new code",
    );
  }
  await CodChallengeModel.deleteOne({ orderId: order._id });
  return { orderId: String(order._id), alreadyConfirmed: false };
}
