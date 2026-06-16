import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import env from "@config/env.js";
import path from "path";

// Import generated types
import { ProtoGrpcType } from "../generated/proto/cart.js";
import { CartServiceClient } from "../generated/proto/cart/CartService.js";

const PROTO_PATH = path.resolve("./proto/cart.proto");
const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});
const protoDescriptor = grpc.loadPackageDefinition(packageDefinition) as unknown as ProtoGrpcType;

export const cartClient: CartServiceClient = new protoDescriptor.cart.CartService(
  env.CART_GRPC_URL,
  grpc.credentials.createInsecure()
);
