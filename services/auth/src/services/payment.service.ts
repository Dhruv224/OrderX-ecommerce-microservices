import grpc from "@grpc/grpc-js";
import env from "../config/env.js";
import { paymentClient } from "../clients/payment-client.js";

/**
 * gRPC call to onboard seller in Payment microservice.
 */
export const onboardSellerPaymentService = (
  email: string,
  stripeAccountId: string = ""
): Promise<{ stripeAccountId: string; onboardingUrl: string }> => {
  return new Promise((resolve, reject) => {
    const metadata = new grpc.Metadata();
    metadata.set("x-internal-token", env.INTERNAL_API_KEY);

    paymentClient.OnboardSeller({ email, stripeAccountId }, metadata, (err, response) => {
      if (err) return reject(err);

      resolve({
        stripeAccountId: response?.stripeAccountId || "",
        onboardingUrl: response?.onboardingUrl || "",
      });
    });
  });
};

/**
 * gRPC call to check Stripe verification status in Payment microservice.
 */
export const getStripeAccountStatusService = (
  stripeAccountId: string
): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    const metadata = new grpc.Metadata();
    metadata.set("x-internal-token", env.INTERNAL_API_KEY);

    paymentClient.GetStripeAccountStatus({ stripeAccountId }, metadata, (err, response) => {
      if (err) return reject(err);

      resolve(response?.isVerified || false);
    });
  });
};
