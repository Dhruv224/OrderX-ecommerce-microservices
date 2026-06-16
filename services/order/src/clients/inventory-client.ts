import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import env from "@config/env.js";
import path from "path";

// Import generated types
import { ProtoGrpcType } from "../generated/proto/inventory.js";
import { InventoryServiceClient } from "../generated/proto/inventory/InventoryService.js";

const PROTO_PATH = path.resolve("./proto/inventory.proto");
const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});
const protoDescriptor = grpc.loadPackageDefinition(packageDefinition) as unknown as ProtoGrpcType;

export const inventoryClient: InventoryServiceClient = new protoDescriptor.inventory.InventoryService(
  env.INVENTORY_GRPC_URL,
  grpc.credentials.createInsecure()
);
