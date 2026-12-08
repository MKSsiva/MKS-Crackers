
import express from "express";
import { verifyToken, requireAdmin } from "../middleware/authMiddleware.js";
import homepagePromoUploadMiddleware from "../middleware/homepagePromoUploadMiddleware.js";
import homepagePromoImageController from "../controllers/homepagePromoImageController.js";

const router = express.Router();

router.post(
  "/admin/promo/image",
  verifyToken,
  requireAdmin,
  homepagePromoUploadMiddleware.single("image"),
  homepagePromoImageController
);

export default router;
