import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import path from "path";
import env from "./config/env.js";

// Import controller handlers
import { getCart } from "./controllers/grpc/cart.controller.js";

// Import generated types
import { ProtoGrpcType } from "./generated/proto/cart.js";
import { grpcGuard } from "@middlewares/grpc-guard.js";

const PROTO_PATH = path.resolve("./proto/cart.proto");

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
            const cartProto = protoDescriptor.cart;

            // Register CartService
            server.addService(cartProto.CartService.service, {
                GetCart: grpcGuard(getCart),
            });

            server.bindAsync(GRPC_PORT, grpc.ServerCredentials.createInsecure(), (err, port) => {
                if (err) {
                    console.error("[CART gRPC] Binding failed:", err);
                    return reject(err);
                }

                console.log(`[CART gRPC] Server running securely on port ${port}`);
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
                console.log("[CART gRPC] Server stopped");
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
