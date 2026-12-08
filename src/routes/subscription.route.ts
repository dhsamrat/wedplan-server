
import { Router } from "express";
import { getMySubscription } from "../controllers/subscription.controller.js";

const router = Router();

router.get("/me", getMySubscription);

export default router;

