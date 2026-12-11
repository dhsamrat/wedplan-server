
import { Router } from "express";

import { uploadImage } from "../middleware/upload.middleware.js";
import { uploadServiceImage } from "../controllers/upload.controller.js";
import { requireAuthenticatedUser } from "../middleware/require-authenticated-user.middleware.js";

const router = Router();

router.post(
  "/image",
  requireAuthenticatedUser,
  uploadImage.single("image"),
  uploadServiceImage
);

export default router;
