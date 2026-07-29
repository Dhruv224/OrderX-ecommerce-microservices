import { Request, Response } from "express";
import stripe from "../lib/stripe.js";
import env from "../config/env.js";
import paymentService from "../services/payment.service.js";

export const handleStripeWebhook = async (req: Request, res: Response) => {
  const sig = req.headers["stripe-signature"];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      (req as any).rawBody,
      sig as string,
      env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err: any) {
    console.error(`[WEBHOOK ERROR] Signature verification failed:`, err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    if (event.type === "checkout.session.completed") {
      await paymentService.processCompletedCheckout(event.data.object);
    } else if (event.type === "checkout.session.expired") {
      await paymentService.processFailedCheckout(event.data.object, "Stripe Checkout session expired");
    }

    res.json({ received: true });
  } catch (error: any) {
    console.error(`[WEBHOOK PROCESSING ERROR]`, error);
    res.status(500).json({ error: error.message });
  }
};
