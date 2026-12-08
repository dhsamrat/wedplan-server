
import type { Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { ObjectId } from "mongodb";
import { auth } from "../config/auth.js";
import { getDB } from "../config/db.js";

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
