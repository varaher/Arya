import Razorpay from "razorpay";
import crypto from "crypto";
import { db } from "../db";
import { aryaSubscriptions, aryaUsers } from "@shared/schema";
import { eq } from "drizzle-orm";

let _razorpay: Razorpay | null = null;
function getRazorpay(): Razorpay {
  if (!_razorpay) {
    if (!process.env.RAZORPAY_KEY_ID) throw new Error("RAZORPAY_KEY_ID not set");
    _razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET || "",
    });
  }
  return _razorpay;
}

export type SubscriptionPlan = "core" | "pro" | "elite";

export const PLAN_CONFIG = {
  core: {
    name: "ARYA Core",
    // India (Razorpay / INR)
    amountInr: 249,
    amountInrAnnual: 2490,
    razorpayPlanId:       process.env.RAZORPAY_PLAN_ID_CORE        || "",
    razorpayPlanIdAnnual: process.env.RAZORPAY_PLAN_ID_CORE_ANNUAL || "",
    // International (Paddle / USD)
    amountUsd: 3.99,
    amountUsdAnnual: 32,
    paddlePriceId: process.env.PADDLE_PRICE_ID_CORE || "",
    paddlePriceIdAnnual: process.env.PADDLE_PRICE_ID_CORE_ANNUAL || "",
    // Limits
    chatsPerDay: 9999,
    voiceMinutesPerMonth: 150,
    maxGoals: 10,
    memoryRetentionDays: 30,
    features: [
      "Unlimited conversations",
      "150 min voice per month",
      "Up to 10 goals",
      "30-day memory",
      "Weekly Review + Morning Briefing",
      "KAAL Basic + Health tracking",
      "All 11 Indian languages",
      "Document & image scan",
    ],
  },
  pro: {
    name: "ARYA Pro",
    // India (Razorpay / INR)
    amountInr: 499,
    amountInrAnnual: 4990,
    razorpayPlanId:       process.env.RAZORPAY_PLAN_ID_PRO        || "",
    razorpayPlanIdAnnual: process.env.RAZORPAY_PLAN_ID_PRO_ANNUAL || "",
    // International (Paddle / USD)
    amountUsd: 7.99,
    amountUsdAnnual: 64,
    paddlePriceId: process.env.PADDLE_PRICE_ID_PRO || "",
    paddlePriceIdAnnual: process.env.PADDLE_PRICE_ID_PRO_ANNUAL || "",
    // Limits
    chatsPerDay: 9999,
    voiceMinutesPerMonth: 500,
    voiceOveragePerMinuteInr: 2,
    voiceOveragePerMinuteUsd: 0.02,
    voiceOverageCapInr: 200,
    voiceOverageCapUsd: 2.40,
    maxGoals: 9999,
    memoryRetentionDays: 365,
    features: [
      "Everything in Core",
      "50 voice min/month (₹2/min above, capped ₹200 · $0.02/min above, capped $2.40)",
      "Unlimited goals",
      "1-year memory",
      "KAAL Full + Business Mind",
      "Market Lens",
      "Early access to new features",
    ],
  },
  elite: {
    name: "ARYA Elite",
    // India (Razorpay / INR)
    amountInr: 999,
    amountInrAnnual: 9990,
    razorpayPlanId:       process.env.RAZORPAY_PLAN_ID_ELITE        || "",
    razorpayPlanIdAnnual: process.env.RAZORPAY_PLAN_ID_ELITE_ANNUAL || "",
    // International (Paddle / USD)
    amountUsd: 14.99,
    amountUsdAnnual: 119,
    paddlePriceId: process.env.PADDLE_PRICE_ID_ELITE || "",
    paddlePriceIdAnnual: process.env.PADDLE_PRICE_ID_ELITE_ANNUAL || "",
    // Limits
    chatsPerDay: 9999,
    voiceMinutesPerMonth: 9999,
    maxGoals: 9999,
    memoryRetentionDays: 36500,
    features: [
      "Everything in Pro",
      "Unlimited voice — no metering",
      "Lifetime memory",
      "Priority response speed",
      "KAAL Full Vedic experience",
      "Monthly Life Review",
    ],
  },
};

export function isRazorpayConfigured(): boolean {
  return !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export function getRazorpayKeyId(): string {
  return process.env.RAZORPAY_KEY_ID || "";
}

export type BillingCycle = "monthly" | "annual";

export async function createSubscription(
  plan: SubscriptionPlan,
  userId: string,
  userName?: string,
  userEmail?: string,
  billing: BillingCycle = "monthly",
): Promise<any> {
  const config = PLAN_CONFIG[plan];
  const isAnnual = billing === "annual";
  const planId = isAnnual ? config.razorpayPlanIdAnnual : config.razorpayPlanId;

  if (!planId) {
    const envKey = isAnnual
      ? `RAZORPAY_PLAN_ID_${plan.toUpperCase()}_ANNUAL`
      : `RAZORPAY_PLAN_ID_${plan.toUpperCase()}`;
    throw new Error(`Razorpay ${billing} plan ID for "${plan}" not configured. Set ${envKey} env var.`);
  }

  const subscription = await (getRazorpay().subscriptions as any).create({
    plan_id: planId,
    // annual = 1 charge upfront; monthly = 12 recurring charges
    total_count: isAnnual ? 1 : 12,
    quantity: 1,
    customer_notify: 1,
    notes: { userId, plan, billing, userName: userName || "", userEmail: userEmail || "" },
  });

  await db.insert(aryaSubscriptions).values({
    userId,
    plan,
    status: "created",
    razorpaySubscriptionId: subscription.id,
    amountInr: isAnnual ? config.amountInrAnnual : config.amountInr,
  } as any);

  return subscription;
}

export async function cancelUserSubscription(userId: string): Promise<void> {
  const [user] = await db.select().from(aryaUsers).where(eq(aryaUsers.id, userId)).limit(1);
  const subId = (user as any)?.razorpaySubscriptionId;
  if (subId) {
    try {
      await (getRazorpay().subscriptions as any).cancel(subId, false);
    } catch (e: any) {
      console.error("[RAZORPAY] Cancel failed:", e.message);
    }
    await db.update(aryaSubscriptions)
      .set({ status: "cancelled", updatedAt: new Date() } as any)
      .where(eq(aryaSubscriptions.razorpaySubscriptionId, subId));
  }
  await db.update(aryaUsers)
    .set({ plan: "free", planExpiresAt: null, razorpaySubscriptionId: null } as any)
    .where(eq(aryaUsers.id, userId));
}

function matchesHexSignature(expected: string, received: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(expected) || !/^[a-f0-9]{64}$/i.test(received)) return false;
  const expectedBuffer = Buffer.from(expected, "hex");
  const receivedBuffer = Buffer.from(received, "hex");
  return expectedBuffer.length === receivedBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
}

export function verifyPaymentSignature(
  razorpayPaymentId: string,
  razorpaySubscriptionId: string,
  razorpaySignature: string,
): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const payload = `${razorpayPaymentId}|${razorpaySubscriptionId}`;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
  return matchesHexSignature(expected, razorpaySignature);
}

export function verifyWebhookSignature(body: string, signature: string): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("hex");
  return matchesHexSignature(expected, signature);
}

export async function activateUserPlan(
  userId: string,
  plan: SubscriptionPlan,
  razorpaySubscriptionId: string,
  billing: BillingCycle = "monthly",
): Promise<void> {
  const planExpiresAt = new Date();
  if (billing === "annual") {
    planExpiresAt.setFullYear(planExpiresAt.getFullYear() + 1);
  } else {
    planExpiresAt.setMonth(planExpiresAt.getMonth() + 1);
  }
  await db.update(aryaUsers)
    .set({ plan, planExpiresAt, razorpaySubscriptionId } as any)
    .where(eq(aryaUsers.id, userId));
  await db.update(aryaSubscriptions)
    .set({ status: "active", updatedAt: new Date() } as any)
    .where(eq(aryaSubscriptions.razorpaySubscriptionId, razorpaySubscriptionId));
}

export async function handleWebhookEvent(event: string, payload: any): Promise<void> {
  const subEntity = payload?.payload?.subscription?.entity || payload?.subscription?.entity;
  const paymentEntity = payload?.payload?.payment?.entity;
  const subscriptionId = subEntity?.id;
  const paymentId = paymentEntity?.id;
  const notes = subEntity?.notes || {};
  let userId = notes?.userId as string | undefined;
  let plan = notes?.plan as SubscriptionPlan | undefined;

  if (!subscriptionId) {
    console.warn(`[RAZORPAY WEBHOOK] No subscriptionId in payload for event=${event}`);
    return;
  }

  // If notes didn't carry userId/plan, look up from our DB by subscriptionId
  if (!userId || !plan) {
    const [dbRow] = await db
      .select({ userId: aryaSubscriptions.userId, plan: aryaSubscriptions.plan })
      .from(aryaSubscriptions)
      .where(eq(aryaSubscriptions.razorpaySubscriptionId, subscriptionId))
      .limit(1);
    if (dbRow) {
      userId = dbRow.userId;
      plan = dbRow.plan as SubscriptionPlan;
    }
  }

  console.log(`[RAZORPAY WEBHOOK] ${event} | sub=${subscriptionId} | user=${userId} | plan=${plan}`);

  const activationEvents = [
    "subscription.charged",
    "subscription.activated",
    "subscription.pending",  // UPI AutoPay mandate setup
  ];

  if (activationEvents.includes(event) && userId && plan) {
    await activateUserPlan(userId, plan, subscriptionId);
    await db.update(aryaSubscriptions)
      .set({ razorpayPaymentId: paymentId || null, status: "active", updatedAt: new Date() } as any)
      .where(eq(aryaSubscriptions.razorpaySubscriptionId, subscriptionId));
    console.log(`[RAZORPAY WEBHOOK] ✅ Plan activated: user=${userId} plan=${plan}`);
  } else if (event === "subscription.halted" || event === "subscription.cancelled") {
    await db.update(aryaSubscriptions)
      .set({ status: event === "subscription.halted" ? "halted" : "cancelled", updatedAt: new Date() } as any)
      .where(eq(aryaSubscriptions.razorpaySubscriptionId, subscriptionId));
    if (userId) {
      await db.update(aryaUsers)
        .set({ plan: "free", planExpiresAt: null } as any)
        .where(eq(aryaUsers.id, userId));
      console.log(`[RAZORPAY WEBHOOK] Plan reverted to free: user=${userId}`);
    }
  } else {
    console.log(`[RAZORPAY WEBHOOK] Unhandled or incomplete event=${event} userId=${userId} plan=${plan}`);
  }
}

export async function getSubscriptionStatus(userId: string) {
  const [user] = await db.select().from(aryaUsers).where(eq(aryaUsers.id, userId)).limit(1);
  if (!user) return null;

  const plan = (user as any).plan || "free";
  const planExpiresAt: Date | null = (user as any).planExpiresAt || null;

  if (plan !== "free" && planExpiresAt && new Date(planExpiresAt) < new Date()) {
    await db.update(aryaUsers)
      .set({ plan: "free", planExpiresAt: null, razorpaySubscriptionId: null } as any)
      .where(eq(aryaUsers.id, userId));
    return { plan: "free", planExpiresAt: null, isActive: false };
  }

  return {
    plan,
    planExpiresAt,
    isActive: plan !== "free",
    razorpaySubscriptionId: (user as any).razorpaySubscriptionId || null,
  };
}
