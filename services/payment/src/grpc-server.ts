import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import path from "path";
import env from "./config/env.js";

// Import controller handlers
import { createCheckoutSession, onboardSeller, getStripeAccountStatus } from "./controllers/grpc/payment.controller.js";

// Import generated types
import { ProtoGrpcType } from "./generated/proto/payment.js";
import { grpcGuard } from "@middlewares/grpc-guard.js";

const PROTO_PATH = path.resolve("./proto/payment.proto");

const GRPC_PORT = `0.0.0.0:${env.GRPC_PORT}`;
let server: grpc.Server | null = null;

/**
 * Initializes and starts the gRPC server.
 */
export function startGrpcServer(): Promise<void> {
  return new Promise((resolve, reject) => {
    server = new grpc.Server();

    try {
      const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
        keepCase: true,
        longs: String,
        enums: String,
        defaults: true,
        oneofs: true,
      });

      const protoDescriptor = grpc.loadPackageDefinition(packageDefinition) as unknown as ProtoGrpcType;
      const paymentProto = protoDescriptor.payment;

      server.addService(paymentProto.PaymentService.service, {
        CreateCheckoutSession: grpcGuard(createCheckoutSession),
        OnboardSeller: grpcGuard(onboardSeller),
        GetStripeAccountStatus: grpcGuard(getStripeAccountStatus),
      });

      server.bindAsync(GRPC_PORT, grpc.ServerCredentials.createInsecure(), (err, port) => {
        if (err) {
          console.error("[PAYMENT gRPC] Binding failed:", err);
          return reject(err);
        }

        console.log(`[PAYMENT gRPC] Server running securely on port ${port}`);
        resolve();
      });
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Gracefully shuts down the gRPC server.
 */
export function stopGrpcServer(): Promise<void> {
  return new Promise((resolve) => {
    if (server) {
      server.tryShutdown(() => {
        console.log("[PAYMENT gRPC] Server stopped");
        resolve();
      });
    } else {
      resolve();
    }
  });
}

/**
 * Checks if the gRPC server is instantiated.
 */
export function isGrpcServerRunning(): boolean {
  return server !== null;
}
