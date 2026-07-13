import { Router } from "express";
import paymentRouter from "./payment.route.js";
import webhookRouter from "./webhook.route.js";

const router = Router();

router.use("/", paymentRouter);
router.use("/", webhookRouter);

export default router;
