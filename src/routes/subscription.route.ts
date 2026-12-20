import { Router } from "express";

import {
  createCheckoutSession,
  getMySubscription,
} from "../controllers/subscription.controller.js";

import { requireVendor } from "../middleware/require-vendor.middleware.js";

const router = Router();

// Get current vendor subscription
router.get("/me", requireVendor, getMySubscription);

// Create Stripe Checkout Session
router.post("/checkout", requireVendor, createCheckoutSession);

export default router;