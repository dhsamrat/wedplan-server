
import { Router } from "express";

import {
  createBooking,
  getMyBookings,
  cancelBooking,
  getVendorBookingRequests,
  acceptBooking,
  rejectBooking,
} from "../controllers/booking.controller.js";

import { requireCustomer } from "../middleware/require-customer.middleware.js";
import { requireVendor } from "../middleware/require-vendor.middleware.js";

const router = Router();

// Customer routes
router.post("/", requireCustomer, createBooking);
router.get("/my-bookings", requireCustomer, getMyBookings);
router.patch("/:id/cancel", requireCustomer, cancelBooking);

// Vendor routes
router.get("/vendor-requests", requireVendor, getVendorBookingRequests);
router.patch("/:id/accept", requireVendor, acceptBooking);
router.patch("/:id/reject", requireVendor, rejectBooking);

export default router;
