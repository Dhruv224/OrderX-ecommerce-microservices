import { Router } from "express";
import express from "express";
import healthController from "@controllers/health.controller.js";
import { verifyToken } from "@middleware/verifyToken.js";
import { authProxy, inventoryProxy, cartProxy, orderProxy, paymentProxy } from "@proxy/index.js";

const router = Router();

router.get("/health", express.json(), healthController);

// Block internal service-to-service routes from external access
router.use("/auth/internal", (_req, res) => {
  res.status(403).json({ success: false, message: "Forbidden" });
});

router.use(verifyToken);
router.use("/auth", authProxy);
router.use("/inventory", inventoryProxy);
router.use("/cart", cartProxy);
router.use("/orders", orderProxy);
router.use("/payments", paymentProxy);

export default router;
