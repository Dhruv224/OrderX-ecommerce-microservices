import { Router } from "express";
import { handleStripeWebhook } from "../controllers/webhook.controller.js";
import { controllerGuard } from "../middlewares/controller-guard.js";

const webhookRouter = Router();

webhookRouter.post("/webhook", controllerGuard(handleStripeWebhook));

export default webhookRouter;
