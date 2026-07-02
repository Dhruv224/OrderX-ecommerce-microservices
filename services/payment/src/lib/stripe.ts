import env from "@/config/env.js";
import Stripe from "stripe";

const stripe: Stripe = new Stripe(env.STRIPE_SECRET_KEY, {
    typescript: true,
    maxNetworkRetries: 2,
    timeout: 10000,
    appInfo: {
        name: "OrderX Payment Service",
        version: "1.0.0",
    },
});

export default stripe;