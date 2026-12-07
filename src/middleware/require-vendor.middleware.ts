
import type { Request, Response, NextFunction } from "express";
import { ObjectId } from "mongodb";
import { auth } from "../config/auth.js";
import { getDB } from "../config/db.js";

export const requireVendor = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Get request headers for Better Auth session
    const headers = new Headers();

    for (const [key, value] of Object.entries(req.headers)) {
      if (value) {
        headers.set(
          key,
          Array.isArray(value) ? value.join(", ") : value
        );
      }
    }

    // Check user session
    const session = await auth.api.getSession({
      headers,
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "You must be logged in.",
      });
    }

    // Check vendor role
    if (session.user.role !== "vendor") {
      return res.status(403).json({
        success: false,
        message: "Only vendors can access this resource.",
      });
    }

    // Validate user ID
    const userId = session.user.id;

    if (!ObjectId.isValid(userId)) {
      return res.status(401).json({
        success: false,
        message: "Invalid user session.",
      });
    }

    // Find user in MongoDB
    const db = getDB();

    const user = await db.collection("user").findOne({
      _id: new ObjectId(userId),
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account not found.",
      });
    }

    // Block users whose accounts are blocked
    if (user.isBlocked === true) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked. Please contact support.",
      });
    }

    // Allow active vendors
    return next();
  } catch (error) {
    console.error("Vendor authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication failed.",
    });
  }
};
