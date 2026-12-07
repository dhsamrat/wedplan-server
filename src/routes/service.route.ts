
import { Router } from "express";

import {
  createService,
  getMyServices,
  getPendingServices,
  approveService,
  rejectService,
} from "../controllers/service.controller.js";

import { requireAdmin } from "../middleware/require-admin.middleware.js";

const router = Router();

// Vendor routes
router.get("/my-services", getMyServices);
router.post("/", createService);

// Admin routes
router.get("/admin/pending", requireAdmin, getPendingServices);
router.patch("/admin/:id/approve", requireAdmin, approveService);
router.patch("/admin/:id/reject", requireAdmin, rejectService);

export default router;
