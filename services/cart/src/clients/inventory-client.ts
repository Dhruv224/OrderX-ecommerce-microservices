import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import env from "@config/env.js";
import path from "path";

// Import generated types
import { ProtoGrpcType } from "../generated/proto/inventory.js";
import { InventoryServiceClient } from "../generated/proto/inventory/InventoryService.js";

const PROTO_PATH = path.resolve("./proto/inventory.proto");
const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true, // Keep the field case as defined in the proto file (avoids converting snake_case to camelCase)
  longs: String,  // Parse 64-bit integers as strings to prevent precision loss in JavaScript
  enums: String,  // Return enum values as string names instead of integer indexes for better readability
  defaults: true, // Populate empty/omitted fields with their protobuf default values (e.g. 0, "", [])
  oneofs: true,   // Create helper indicator properties on the JS object for oneof choice groups
});
const protoDescriptor = grpc.loadPackageDefinition(packageDefinition) as unknown as ProtoGrpcType;

// Connect client to the Inventory container using config variable
export const inventoryClient: InventoryServiceClient = new protoDescriptor.inventory.InventoryService(
  env.INVENTORY_GRPC_URL,
  grpc.credentials.createInsecure()
);
