import type { Request, Response } from "express";
import { isGrpcServerRunning } from "@/grpc-server.js";

const healthController = (_req: Request, res: Response) => {
  const isGrpcRunning = isGrpcServerRunning();

  return res.status(200).json({
    success: true,
    message: "Payment service is healthy",
    grpc: isGrpcRunning ? "running" : "stopped",
  });
};

export default healthController;
