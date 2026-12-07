
import type { Request, Response, NextFunction } from "express";
import { auth } from "../config/auth.js";

export const requireVendor = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const headers = new Headers();

    for (const [key, value] of Object.entries(req.headers)) {
      if (value) {
        headers.set(
          key,
          Array.isArray(value) ? value.join(", ") : value
        );
      }
    }

    const session = await auth.api.getSession({
      headers,
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "You must be logged in.",
      });
    }

    if (session.user.role !== "vendor") {
      return res.status(403).json({
        success: false,
        message: "Only vendors can upload service images.",
      });
    }

    return next();
  } catch (error) {
    console.error("Vendor authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication failed.",
    });
  }
};
