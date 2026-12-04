import { Router } from "express";
import {
  createService,
  getMyServices,
} from "../controllers/service.controller.js";

const router = Router();

router.get("/my-services", getMyServices);
router.post("/", createService);

export default router;