import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import path from "path";
import env from "./config/env.js";

// Import controller handlers
import { getProducts } from "./controllers/grpc/product.controller.js";

// Import generated types
import { ProtoGrpcType } from "./generated/proto/inventory.js";
import { grpcGuard } from "@middlewares/grpc-guard.js";

const PROTO_PATH = path.resolve("./proto/inventory.proto");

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
        keepCase: true, // Keep the field case as defined in the proto file (avoids converting snake_case to camelCase)
        longs: String,  // Parse 64-bit integers as strings to prevent precision loss in JavaScript
        enums: String,  // Return enum values as string names instead of integer indexes for better readability
        defaults: true, // Populate empty/omitted fields with their protobuf default values (e.g. 0, "", [])
        oneofs: true,   // Create helper indicator properties on the JS object for oneof choice groups
      });

      const protoDescriptor = grpc.loadPackageDefinition(packageDefinition) as unknown as ProtoGrpcType;
      const inventoryProto = protoDescriptor.inventory;

      // Register InventoryService
      server.addService(inventoryProto.InventoryService.service, {
        GetProducts: grpcGuard(getProducts),
      });

      server.bindAsync(GRPC_PORT, grpc.ServerCredentials.createInsecure(), (err, port) => {
        if (err) {
          console.error("[INVENTORY gRPC] Binding failed:", err);
          return reject(err);
        }

        console.log(`[INVENTORY gRPC] Server running securely on port ${port}`);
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
        console.log("[INVENTORY gRPC] Server stopped");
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
