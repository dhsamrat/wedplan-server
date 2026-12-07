
import { Router } from "express";

import {
  getAdminStatistics,
  getAllUsers,
  blockUser,
  unblockUser,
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

export default router;
