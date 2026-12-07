
import type { Request, Response, NextFunction } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { ObjectId } from "mongodb";

import { auth } from "../config/auth.js";
import { getDB } from "../config/db.js";

export const requireAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Check user session
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "You must sign in first.",
      });
    }

    // Check admin role
    if (session.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only admins can access this resource.",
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

    // Find admin account in MongoDB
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

    // Check blocked status
    if (user.isBlocked === true) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked.",
      });
    }

    return next();
  } catch (error) {
    console.error("Admin authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication failed.",
    });
  }
};
