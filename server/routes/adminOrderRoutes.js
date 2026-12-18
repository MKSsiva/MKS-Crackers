import express from "express";
import rateLimit from "express-rate-limit";

import {
  getAllOrders,
  getAdminOrderDetails,
  updateOrderStatus,
  updateAdminOrderPayment,
  deleteAdminOrder,
  deleteBulkAdminOrders,
} from "../controllers/adminOrderController.js";

import {
  verifyToken,
  requireAdmin,
} from "../middleware/authMiddleware.js";

const router = express.Router();

const adminOrderRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});

// All admin order operations require admin authentication.
router.use(adminOrderRateLimiter);
router.use(verifyToken, requireAdmin);

router.get("/", getAllOrders);

router.delete("/bulk", deleteBulkAdminOrders);

router.get("/:id", getAdminOrderDetails);
router.put("/:id/status", updateOrderStatus);
router.put("/:id/payment", updateAdminOrderPayment);

router.delete("/:id", deleteAdminOrder);

export default router;
