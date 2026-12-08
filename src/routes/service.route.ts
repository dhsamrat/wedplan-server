
import { Router } from "express";

import {
  createService,
  getMyServices,
  getPublicServices,
  getServiceById,
  getPendingServices,
  getAllAdminServices,
  approveService,
  rejectService,
  deleteService,
  updateVendorService,
  deleteVendorService,
  updateServiceAvailability,
} from "../controllers/service.controller.js";

import { requireAdmin } from "../middleware/require-admin.middleware.js";
import { requireVendor } from "../middleware/require-vendor.middleware.js";

const router = Router();

// Vendor Services
router.get("/my-services", getMyServices);
router.post("/", createService);

router.patch("/:id/availability", requireVendor, updateServiceAvailability);
router.patch("/:id", requireVendor, updateVendorService);
router.delete("/:id", requireVendor, deleteVendorService);

// Admin Services
router.get("/admin/pending", requireAdmin, getPendingServices);
router.get("/admin/all", requireAdmin, getAllAdminServices);
router.patch("/admin/:id/approve", requireAdmin, approveService);
router.patch("/admin/:id/reject", requireAdmin, rejectService);
router.delete("/admin/:id", requireAdmin, deleteService);

// Public Services
router.get("/", getPublicServices);
router.get("/:id", getServiceById);

export default router;
