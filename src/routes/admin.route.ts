
import { Router } from "express";

import {
  getAdminStatistics,
  getAllUsers,
  blockUser,
  unblockUser,
  getAllTransactions,
} from "../controllers/admin.controller.js";

import { requireAdmin } from "../middleware/require-admin.middleware.js";

const router = Router();

// Admin Dashboard Statistics
router.get("/statistics", requireAdmin, getAdminStatistics);

// Get All Users
router.get("/users", requireAdmin, getAllUsers);

// Block User
router.patch("/users/:id/block", requireAdmin, blockUser);

// Unblock User
router.patch("/users/:id/unblock", requireAdmin, unblockUser);

// Get All Transactions
router.get("/transactions", requireAdmin, getAllTransactions);

export default router;
