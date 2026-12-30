
import express from "express";

import {
  listCategories,
  showCategory,
  storeCategory,
  editCategory,
  removeCategory,
} from "../controllers/categoryController.js";

import {
  verifyToken,
  requireAdmin,
} from "../middleware/authMiddleware.js";

import { mutationLimiter } from "../middleware/rateLimiters.js";
import { categoryUpload } from "../middleware/uploadMiddleware.js";

const router = express.Router();

// Public
router.get("/", listCategories);
router.get("/:id", showCategory);

// Admin only — rate-limited write operations
router.post("/", mutationLimiter, verifyToken, requireAdmin, categoryUpload.single("image"), storeCategory);
router.put("/:id", mutationLimiter, verifyToken, requireAdmin, categoryUpload.single("image"), editCategory);
router.delete("/:id", mutationLimiter, verifyToken, requireAdmin, removeCategory);

export default router;
