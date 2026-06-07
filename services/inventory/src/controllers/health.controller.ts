import mongoose from "mongoose";
import { Request, Response } from "express";
import { isGrpcServerRunning } from "../grpc-server.js";

const healthController = (_req: Request, res: Response) => {
  const dbOk = mongoose.connection.readyState === 1;
  const grpcOk = isGrpcServerRunning();

  return res.status(200).json({
    success: true,
    message: "Inventory service is healthy",
    db: dbOk ? "connected" : "disconnected",
    grpc: grpcOk ? "connected" : "disconnected",
  });
};

export default healthController;
