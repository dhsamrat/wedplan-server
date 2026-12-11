
// import { Router } from "express";

// import {
//   createService,
//   getMyServices,
//   getPublicServices,
//   getServiceById,
//   getPendingServices,
//   getAllAdminServices,
//   approveService,
//   rejectService,
//   deleteService,
//   updateVendorService,
//   deleteVendorService,
//   updateServiceAvailability,
// } from "../controllers/service.controller.js";

// import { requireAdmin } from "../middleware/require-admin.middleware.js";
// import { requireVendor } from "../middleware/require-vendor.middleware.js";

// const router = Router();

// // Vendor Services
// router.get("/my-services", getMyServices);
// router.post("/", createService);

// router.patch("/:id/availability", requireVendor, updateServiceAvailability);
// router.patch("/:id", requireVendor, updateVendorService);
// router.delete("/:id", requireVendor, deleteVendorService);

// // Admin Services
// router.get("/admin/pending", requireAdmin, getPendingServices);
// router.get("/admin/all", requireAdmin, getAllAdminServices);
// router.patch("/admin/:id/approve", requireAdmin, approveService);
// router.patch("/admin/:id/reject", requireAdmin, rejectService);
// router.delete("/admin/:id", requireAdmin, deleteService);

// // Public Services
// router.get("/", getPublicServices);
// router.get("/:id", getServiceById);

// export default router;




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

/*
|--------------------------------------------------------------------------
| Vendor Routes
|--------------------------------------------------------------------------
| All vendor routes require:
| 1. Valid login session
| 2. Vendor role
| 3. Account must not be blocked
*/

// Get logged-in vendor's services
router.get("/my-services", requireVendor, getMyServices);

// Create a new service
router.post("/", requireVendor, createService);

// Update service availability
router.patch(
  "/:id/availability",
  requireVendor,
  updateServiceAvailability
);

// Update own service
router.patch("/:id", requireVendor, updateVendorService);

// Delete own service
router.delete("/:id", requireVendor, deleteVendorService);

/*
|--------------------------------------------------------------------------
| Admin Routes
|--------------------------------------------------------------------------
| Only active admin accounts can access these routes.
*/

// Get pending services
router.get("/admin/pending", requireAdmin, getPendingServices);

// Get all services for admin
router.get("/admin/all", requireAdmin, getAllAdminServices);

// Approve service
router.patch(
  "/admin/:id/approve",
  requireAdmin,
  approveService
);

// Reject service
router.patch(
  "/admin/:id/reject",
  requireAdmin,
  rejectService
);

// Delete service
router.delete(
  "/admin/:id",
  requireAdmin,
  deleteService
);

/*
|--------------------------------------------------------------------------
| Public Routes
|--------------------------------------------------------------------------
*/

// Get approved and active services
router.get("/", getPublicServices);

// Get a single public service by ID
router.get("/:id", getServiceById);

export default router;
