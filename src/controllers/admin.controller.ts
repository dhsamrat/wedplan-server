
import type { Request, Response } from "express";
import { ObjectId } from "mongodb";
import type { Document as MongoDocument } from "mongodb";
import { getDB } from "../config/db.js";

// ==========================================
// Admin Dashboard Statistics
// ==========================================

export const getAdminStatistics = async (
  _req: Request,
  res: Response
) => {
  try {
    const db = getDB();

    const usersCollection = db.collection("user");
    const servicesCollection = db.collection("services");

    const [
      totalUsers,
      totalVendors,
      totalCustomers,
      totalServices,
      pendingServices,
      approvedServices,
      rejectedServices,
    ] = await Promise.all([
      usersCollection.countDocuments(),
      usersCollection.countDocuments({ role: "vendor" }),
      usersCollection.countDocuments({ role: "customer" }),
      servicesCollection.countDocuments(),
      servicesCollection.countDocuments({ status: "pending" }),
      servicesCollection.countDocuments({ status: "approved" }),
      servicesCollection.countDocuments({ status: "rejected" }),
    ]);

    return res.status(200).json({
      success: true,
      statistics: {
        totalUsers,
        totalVendors,
        totalCustomers,
        totalServices,
        pendingServices,
        approvedServices,
        rejectedServices,
      },
    });
  } catch (error) {
    console.error("Admin statistics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load admin statistics.",
    });
  }
};

// ==========================================
// Get All Users
// ==========================================

export const getAllUsers = async (
  req: Request,
  res: Response
) => {
  try {
    const db = getDB();
    const usersCollection = db.collection("user");

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : "";

    const role =
      typeof req.query.role === "string"
        ? req.query.role.trim()
        : "";

    const page = Math.max(
      1,
      Number.parseInt(String(req.query.page || "1"), 10) || 1
    );

    const limit = Math.min(
      50,
      Math.max(
        1,
        Number.parseInt(String(req.query.limit || "10"), 10) || 10
      )
    );

    const filter: import("mongodb").Filter<MongoDocument> = {};

    if (role && ["admin", "vendor", "customer"].includes(role)) {
      filter.role = role;
    }

    if (search) {
      const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.$or = [
        { name: { $regex: escapedSearch, $options: "i" } },
        { email: { $regex: escapedSearch, $options: "i" } },
      ];
    }

    const totalUsers = await usersCollection.countDocuments(filter);

    const users = await usersCollection
      .find(filter)
      .project({
        name: 1,
        email: 1,
        image: 1,
        role: 1,
        isBlocked: 1,
        createdAt: 1,
      })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();

    return res.status(200).json({
      success: true,
      users,
      pagination: {
        currentPage: page,
        limit,
        totalUsers,
        totalPages: Math.ceil(totalUsers / limit),
      },
    });
  } catch (error) {
    console.error("Get all users error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load users.",
    });
  }
};

// ==========================================
// Block User
// ==========================================

export const blockUser = async (
  req: Request,
  res: Response
) => {
  return updateUserBlockStatus(req, res, true);
};

// ==========================================
// Unblock User
// ==========================================

export const unblockUser = async (
  req: Request,
  res: Response
) => {
  return updateUserBlockStatus(req, res, false);
};

// ==========================================
// Update User Block Status
// ==========================================

const updateUserBlockStatus = async (
  req: Request,
  res: Response,
  isBlocked: boolean
) => {
  try {
    const userId = req.params.id;

    if (typeof userId !== "string" || !ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    const db = getDB();
    const usersCollection = db.collection("user");

    const user = await usersCollection.findOne({
      _id: new ObjectId(userId),
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin accounts cannot be blocked.",
      });
    }

    await usersCollection.updateOne(
      { _id: new ObjectId(userId) },
      {
        $set: {
          isBlocked,
          updatedAt: new Date(),
        },
      }
    );

    return res.status(200).json({
      success: true,
      message: isBlocked
        ? "User blocked successfully."
        : "User unblocked successfully.",
    });
  } catch (error) {
    console.error("Update user block status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update user status.",
    });
  }
};



// ==========================================
// Get All Transactions (Admin)
// ==========================================

export const getAllTransactions = async (
  req: Request,
  res: Response
) => {
  try {
    const db = getDB();
    const transactionsCollection = db.collection("transactions");
    const usersCollection = db.collection("user");

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : "";

    const status =
      typeof req.query.status === "string"
        ? req.query.status.trim()
        : "";

    const page = Math.max(
      1,
      Number.parseInt(String(req.query.page || "1"), 10) || 1
    );

    const limit = Math.min(
      50,
      Math.max(
        1,
        Number.parseInt(String(req.query.limit || "10"), 10) || 10
      )
    );

    const filter: import("mongodb").Filter<MongoDocument> = {};

    if (status && ["pending", "completed", "failed", "cancelled"].includes(status)) {
      filter.status = status;
    }

    if (search) {
      const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.$or = [
        { transactionId: { $regex: escapedSearch, $options: "i" } },
        { customerEmail: { $regex: escapedSearch, $options: "i" } },
        { customerName: { $regex: escapedSearch, $options: "i" } },
      ];
    }

    const totalTransactions =
      await transactionsCollection.countDocuments(filter);

    const transactions = await transactionsCollection
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();

    const enrichedTransactions = await Promise.all(
      transactions.map(async (transaction) => {
        const customerId = transaction.customerId;

        let customer = null;

        if (typeof customerId === "string" && ObjectId.isValid(customerId)) {
          customer = await usersCollection.findOne(
            { _id: new ObjectId(customerId) },
            {
              projection: {
                name: 1,
                email: 1,
                image: 1,
              },
            }
          );
        }

        return {
          ...transaction,
          customer: customer
            ? {
                name: customer.name,
                email: customer.email,
                image: customer.image,
              }
            : null,
        };
      })
    );

    return res.status(200).json({
      success: true,
      transactions: enrichedTransactions,
      pagination: {
        currentPage: page,
        limit,
        totalTransactions,
        totalPages: Math.ceil(totalTransactions / limit),
      },
    });
  } catch (error) {
    console.error("Get all transactions error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load transactions.",
    });
  }
};
