
import type { Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { ObjectId } from "mongodb";
import { auth } from "../config/auth.js";
import { getDB } from "../config/db.js";
import type {
  CreateServiceInput,
  ServiceDocument,
} from "../models/service.model.js";

// Create Service (Vendor)



export const createService = async (req: Request, res: Response) => {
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
        message: "Only vendors can create services.",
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

    // Check Premium subscription expiry.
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
        }
      );
    }

    const isPremium =
      vendor.subscriptionPlan === "premium" &&
      !subscriptionExpired;

    const subscriptionPlan = isPremium ? "premium" : "free";

    // Free Plan: Maximum 3 active services.
    if (!isPremium) {
      const activeServiceCount = await db
        .collection<ServiceDocument>("services")
        .countDocuments({
          vendorId: session.user.id,
          isActive: true,
        });

      if (activeServiceCount >= 3) {
        return res.status(403).json({
          success: false,
          message:
            "Free Plan allows only 3 active services. Upgrade to Premium for unlimited services.",
          code: "FREE_PLAN_LIMIT_REACHED",
        });
      }
    }

    const {
      title,
      category,
      description,
      price,
      location,
      images,
    } = req.body as CreateServiceInput;

    // Validate service information.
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
      Number(price) <= 0 ||
      (images !== undefined &&
        (!Array.isArray(images) ||
          !images.every(
            (image: unknown) => typeof image === "string"
          )))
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

    const result = await db
      .collection<ServiceDocument>("services")
      .insertOne(service);

    return res.status(201).json({
      success: true,
      message: "Service submitted successfully for admin review.",
      serviceId: result.insertedId,
      subscriptionPlan,
    });
  } catch (error) {
    console.error("Create service error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create service.",
    });
  }
};


// Get Vendor's Services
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

// Get Public Services (Customer / Visitor)
// Only approved and active services are visible.
export const getPublicServices = async (req: Request, res: Response) => {
  try {
    const { search, category, location } = req.query;

    const filter: Record<string, unknown> = {
      status: "approved",
      isActive: true,
    };

    if (typeof search === "string" && search.trim()) {
      filter.title = {
        $regex: search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      };
    }

    if (typeof category === "string" && category.trim()) {
      filter.category = category.trim();
    }

    if (typeof location === "string" && location.trim()) {
      filter.location = {
        $regex: location.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      };
    }

    const services = await getDB()
      .collection<ServiceDocument>("services")
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      total: services.length,
      services,
    });
  } catch (error) {
    console.error("Get public services error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load services.",
    });
  }
};

// Get Single Service Details
export const getServiceById = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    const service = await getDB()
      .collection<ServiceDocument>("services")
      .findOne({
        _id: new ObjectId(id),
        status: "approved",
        isActive: true,
      });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found or unavailable.",
      });
    }

    return res.status(200).json({
      success: true,
      service,
    });
  } catch (error) {
    console.error("Get service details error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load service details.",
    });
  }
};

// Get All Pending Services (Admin)
export const getPendingServices = async (
  req: Request,
  res: Response
) => {
  try {
    const services = await getDB()
      .collection<ServiceDocument>("services")
      .find({ status: "pending" })
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      services,
    });
  } catch (error) {
    console.error("Get pending services error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load pending services.",
    });
  }
};

// Approve Service (Admin)
export const approveService = async (
  req: Request,
  res: Response
) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    const result = await getDB()
      .collection<ServiceDocument>("services")
      .updateOne(
        { _id: new ObjectId(id), status: "pending" },
        {
          $set: {
            status: "approved",
            updatedAt: new Date(),
          },
        }
      );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Pending service not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service approved successfully.",
    });
  } catch (error) {
    console.error("Approve service error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to approve service.",
    });
  }
};

// Reject Service (Admin)
export const rejectService = async (
  req: Request,
  res: Response
) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    const result = await getDB()
      .collection<ServiceDocument>("services")
      .updateOne(
        { _id: new ObjectId(id), status: "pending" },
        {
          $set: {
            status: "rejected",
            updatedAt: new Date(),
          },
        }
      );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Pending service not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service rejected successfully.",
    });
  } catch (error) {
    console.error("Reject service error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to reject service.",
    });
  }
};

// Get All Services (Admin)
export const getAllAdminServices = async (
  req: Request,
  res: Response
) => {
  try {
    const { status, search } = req.query;

    const filter: Record<string, unknown> = {};

    // Filter by service status
    if (
      typeof status === "string" &&
      ["pending", "approved", "rejected"].includes(status)
    ) {
      filter.status = status;
    }

    // Search by service title
    if (typeof search === "string" && search.trim()) {
      const escapedSearch = search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.title = {
        $regex: escapedSearch,
        $options: "i",
      };
    }

    const services = await getDB()
      .collection<ServiceDocument>("services")
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      total: services.length,
      services,
    });
  } catch (error) {
    console.error("Get all admin services error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load services.",
    });
  }
};

// Delete Service (Admin)
export const deleteService = async (
  req: Request,
  res: Response
) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    const result = await getDB()
      .collection<ServiceDocument>("services")
      .deleteOne({
        _id: new ObjectId(id),
      });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Service not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service deleted successfully.",
    });
  } catch (error) {
    console.error("Delete service error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete service.",
    });
  }
};


// ==========================================
// Update Service (Vendor)
// ==========================================

export const updateVendorService = async (
  req: Request,
  res: Response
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
        message: "Only vendors can update services.",
      });
    }

    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    const {
      title,
      category,
      description,
      price,
      location,
      images,
    } = req.body;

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
      Number(price) <= 0 ||
      (images !== undefined &&
        (!Array.isArray(images) ||
          !images.every((image: unknown) => typeof image === "string")))
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid service information.",
      });
    }

    const result = await getDB()
      .collection<ServiceDocument>("services")
      .updateOne(
        {
          _id: new ObjectId(id),
          vendorId: session.user.id,
        },
        {
          $set: {
            title: title.trim(),
            category: category.trim(),
            description: description.trim(),
            price: Number(price),
            location: location.trim(),
            ...(images !== undefined ? { images } : {}),
            status: "pending",
            updatedAt: new Date(),
          },
        }
      );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Your service was not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service updated and submitted for admin review.",
    });
  } catch (error) {
    console.error("Update vendor service error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update service.",
    });
  }
};

// ==========================================
// Delete Service (Vendor)
// ==========================================

export const deleteVendorService = async (
  req: Request,
  res: Response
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
        message: "Only vendors can delete services.",
      });
    }

    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    const result = await getDB()
      .collection<ServiceDocument>("services")
      .deleteOne({
        _id: new ObjectId(id),
        vendorId: session.user.id,
      });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Your service was not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service deleted successfully.",
    });
  } catch (error) {
    console.error("Delete vendor service error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete service.",
    });
  }
};

// ==========================================
// Update Service Availability (Vendor)
// ==========================================

export const updateServiceAvailability = async (
  req: Request,
  res: Response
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
        message: "Only vendors can update service availability.",
      });
    }

    const id = req.params.id;
    const { isActive } = req.body;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Availability must be true or false.",
      });
    }

    const db = getDB();

    const vendor = await db.collection("user").findOne({
      _id: new ObjectId(session.user.id),
    });

    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: "Vendor account not found.",
      });
    }

    // Check whether Premium membership is still valid.
    const expiryDate = vendor.subscriptionExpiresAt
      ? new Date(
          vendor.subscriptionExpiresAt as Date | string
        )
      : null;

    const isPremium =
      vendor.subscriptionPlan === "premium" &&
      (!expiryDate || expiryDate.getTime() > Date.now());

    // Automatically downgrade expired Premium accounts.
    if (
      vendor.subscriptionPlan === "premium" &&
      expiryDate &&
      expiryDate.getTime() <= Date.now()
    ) {
      await db.collection("user").updateOne(
        { _id: new ObjectId(session.user.id) },
        {
          $set: {
            subscriptionPlan: "free",
          },
        }
      );
    }

    // Only approved services can be activated.
    if (isActive) {
      const service = await db
        .collection<ServiceDocument>("services")
        .findOne({
          _id: new ObjectId(id),
          vendorId: session.user.id,
          status: "approved",
        });

      if (!service) {
        return res.status(404).json({
          success: false,
          message:
            "Approved service not found. Pending or rejected services cannot be activated.",
        });
      }

      // Free Plan: maximum 3 active services.
      if (!isPremium && !service.isActive) {
        const activeServiceCount = await db
          .collection<ServiceDocument>("services")
          .countDocuments({
            vendorId: session.user.id,
            isActive: true,
          });

        if (activeServiceCount >= 3) {
          return res.status(403).json({
            success: false,
            message:
              "Free Plan allows only 3 active services. Upgrade to Premium for unlimited services.",
            code: "FREE_PLAN_LIMIT_REACHED",
          });
        }
      }
    }

    const result = await db
      .collection<ServiceDocument>("services")
      .updateOne(
        {
          _id: new ObjectId(id),
          vendorId: session.user.id,
          ...(isActive ? { status: "approved" as const } : {}),
        },
        {
          $set: {
            isActive,
            updatedAt: new Date(),
          },
        }
      );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Your service was not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Service ${isActive ? "activated" : "deactivated"} successfully.`,
    });
  } catch (error) {
    console.error("Update service availability error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update service availability.",
    });
  }
};


