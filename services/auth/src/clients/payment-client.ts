import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import env from "../config/env.js";
import path from "path";

import { ProtoGrpcType } from "../generated/proto/payment.js";
import { PaymentServiceClient } from "../generated/proto/payment/PaymentService.js";

const PROTO_PATH = path.resolve("./proto/payment.proto");
const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});
const protoDescriptor = grpc.loadPackageDefinition(packageDefinition) as unknown as ProtoGrpcType;

export const paymentClient: PaymentServiceClient = new protoDescriptor.payment.PaymentService(
  env.PAYMENT_GRPC_URL,
  grpc.credentials.createInsecure()
);
