import express from "express";

import homepagePromoUpload from "../middleware/homepagePromoUploadMiddleware.js";

import {
  uploadHomepagePromoImage,
} from "../controllers/homepagePromoController.js";

import {
  getHomepagePromo,
  getAdminHomepagePromo,
  updateHomepagePromo,
} from "../controllers/homepagePromoController.js";

import {
  verifyToken,
  requireAdmin,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// =====================================================
// CUSTOMER
// =====================================================

router.get(
  "/promo",
  getHomepagePromo
);

// =====================================================
// ADMIN
// =====================================================

router.get(
  "/admin/promo",
  verifyToken,
  requireAdmin,
  getAdminHomepagePromo
);

router.put(
  "/admin/promo",
  verifyToken,
  requireAdmin,
  updateHomepagePromo
);

router.post(
  "/admin/promo/image",
  verifyToken,
  requireAdmin,
  homepagePromoUpload.single("image"),
  uploadHomepagePromoImage
);

export default router;