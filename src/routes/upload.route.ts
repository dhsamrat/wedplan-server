import { Router } from "express";
import { uploadImage } from "../middleware/upload.middleware.js";
import { uploadServiceImage } from "../controllers/upload.controller.js";

const router = Router();

router.post(
  "/image",
  uploadImage.single("image"),
  uploadServiceImage
);

export default router;