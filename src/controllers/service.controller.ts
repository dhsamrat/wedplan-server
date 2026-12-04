
import type { Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../config/auth.js";
import { getDB } from "../config/db.js";
import type {
  CreateServiceInput,
  ServiceDocument,
} from "../models/service.model.js";

export const createService = async (req: Request, res: Response) => {
  try {
    // Verify logged-in user
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "You must sign in first.",
      });
    }

    // Only vendors can create services
    if (session.user.role !== "vendor") {
      return res.status(403).json({
        success: false,
        message: "Only vendors can create services.",
      });
    }

    const {
      title,
      category,
      description,
      price,
      location,
      images,
    } = req.body as CreateServiceInput;

    // Validate required fields
    if (
      typeof title !== "string" ||
      title.trim().length < 3 ||
      typeof category !== "string" ||
      !category.trim() ||
      typeof description !== "string" ||
      description.trim().length < 20 ||
      typeof location !== "string" ||
      !location.trim() ||
      !Number.isFinite(Number(price)) ||
      Number(price) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid service information.",
      });
    }

    const service: ServiceDocument = {
      vendorId: session.user.id,
      title: title.trim(),
      category: category.trim(),
      description: description.trim(),
      price: Number(price),
      location: location.trim(),
      images: Array.isArray(images) ? images : [],
      status: "pending",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await getDB()
      .collection<ServiceDocument>("services")
      .insertOne(service);

    return res.status(201).json({
      success: true,
      message: "Service submitted successfully for admin review.",
      serviceId: result.insertedId,
    });
  } catch (error) {
    console.error("Create service error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create service.",
    });
  }
};
export const getMyServices = async (req: Request, res: Response) => {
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
        message: "Only vendors can view their services.",
      });
    }

    const services = await getDB()
      .collection<ServiceDocument>("services")
      .find({ vendorId: session.user.id })
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      services,
    });
  } catch (error) {
    console.error("Get my services error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load your services.",
    });
  }
};