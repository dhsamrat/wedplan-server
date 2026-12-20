
import type { Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { ObjectId } from "mongodb";
import { auth } from "../config/auth.js";
import { getDB } from "../config/db.js";
import { stripe } from "../config/stripe.js";

// Create Stripe Checkout Session
export const createCheckoutSession = async (
  req: Request,
  res: Response,
) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "You must sign in first.",
      });
    }

    if (session.user.role !== "vendor") {
      return res.status(403).json({
        success: false,
        message: "Only vendors can purchase Premium.",
      });
    }

    if (!ObjectId.isValid(session.user.id)) {
      return res.status(401).json({
        success: false,
        message: "Invalid user account.",
      });
    }

    const db = getDB();
    const vendorId = new ObjectId(session.user.id);

    const vendor = await db.collection("user").findOne({
      _id: vendorId,
    });

    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: "Vendor account not found.",
      });
    }

    if (vendor.isBlocked === true) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked.",
      });
    }

    const clientUrl = process.env.CLIENT_URL;

    if (!clientUrl) {
      return res.status(500).json({
        success: false,
        message: "Client URL is not configured.",
      });
    }

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: session.user.email,
      line_items: [
        {
          price_data: {
            currency: "bdt",
            product_data: {
              name: "WedPlan Premium Plan",
              description: "365 days of unlimited active services.",
            },
            unit_amount: 99900,
          },
          quantity: 1,
        },
      ],
      metadata: {
        vendorId: session.user.id,
        plan: "premium",
        durationDays: "365",
      },
      success_url: `${clientUrl}/vendor/dashboard/subscription/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/vendor/dashboard/subscription/cancel`,
    });

    return res.status(200).json({
      success: true,
      checkoutUrl: checkoutSession.url,
    });
  } catch (error) {
    console.error("Create checkout session error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create payment session.",
    });
  }
};

// Get Vendor Subscription
export const getMySubscription = async (
  req: Request,
  res: Response,
) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "You must sign in first.",
      });
    }

    if (session.user.role !== "vendor") {
      return res.status(403).json({
        success: false,
        message: "Only vendors can access subscription details.",
      });
    }

    if (!ObjectId.isValid(session.user.id)) {
      return res.status(401).json({
        success: false,
        message: "Invalid user account.",
      });
    }

    const db = getDB();
    const vendorId = new ObjectId(session.user.id);

    const vendor = await db.collection("user").findOne(
      { _id: vendorId },
      {
        projection: {
          subscriptionPlan: 1,
          subscriptionExpiresAt: 1,
        },
      },
    );

    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: "Vendor account not found.",
      });
    }

    const expiryDate = vendor.subscriptionExpiresAt
      ? new Date(vendor.subscriptionExpiresAt as Date | string)
      : null;

    const subscriptionExpired =
      vendor.subscriptionPlan === "premium" &&
      expiryDate !== null &&
      !Number.isNaN(expiryDate.getTime()) &&
      expiryDate.getTime() <= Date.now();

    if (subscriptionExpired) {
      await db.collection("user").updateOne(
        { _id: vendorId },
        {
          $set: {
            subscriptionPlan: "free",
          },
        },
      );
    }

    const currentPlan = subscriptionExpired
      ? "free"
      : vendor.subscriptionPlan === "premium"
        ? "premium"
        : "free";

    return res.status(200).json({
      success: true,
      subscription: {
        plan: currentPlan,
        expiresAt: currentPlan === "premium" ? expiryDate : null,
      },
    });
  } catch (error) {
    console.error("Get subscription error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch subscription details.",
    });
  }
};



export const handleStripeWebhook = async (
  req: Request,
  res: Response,
) => {
  const signature = req.headers["stripe-signature"];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return res.status(400).send("Missing Stripe webhook signature or secret.");
  }

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      webhookSecret,
    );
  } catch (error) {
    console.error("Stripe webhook verification failed:", error);
    return res.status(400).send("Invalid webhook signature.");
  }

  if (event.type !== "checkout.session.completed") {
    return res.status(200).json({ received: true });
  }

  try {
    const checkout = event.data.object;

    if (
      checkout.payment_status !== "paid" ||
      checkout.mode !== "payment" ||
      checkout.currency !== "bdt" ||
      checkout.amount_total !== 99900
    ) {
      return res.status(400).send("Payment is not valid.");
    }

    const vendorId = checkout.metadata?.vendorId;

    if (!vendorId || !ObjectId.isValid(vendorId)) {
      return res.status(400).send("Invalid vendor information.");
    }

    const db = getDB();
    const vendorObjectId = new ObjectId(vendorId);

    const vendor = await db.collection("user").findOne({
      _id: vendorObjectId,
      role: "vendor",
    });

    if (!vendor) {
      return res.status(404).send("Vendor not found.");
    }

    // Prevent duplicate webhook processing.
    const transactionResult = await db.collection("transactions").updateOne(
      { stripeSessionId: checkout.id },
      {
        $setOnInsert: {
          vendorId,
          plan: "premium",
          amount: 999,
          currency: "BDT",
          stripeSessionId: checkout.id,
          status: "completed",
          createdAt: new Date(),
        },
      },
      { upsert: true },
    );

    if (transactionResult.upsertedCount === 1) {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 365);

      await db.collection("user").updateOne(
        { _id: vendorObjectId, role: "vendor" },
        {
          $set: {
            subscriptionPlan: "premium",
            subscriptionExpiresAt: expiresAt,
          },
        },
      );
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    console.error("Stripe webhook processing error:", error);
    return res.status(500).send("Webhook processing failed.");
  }
};
