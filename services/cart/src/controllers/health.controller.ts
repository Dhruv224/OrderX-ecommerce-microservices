import type { Request, Response } from "express";
import { db } from "@/db/index.js";
import { sql } from "drizzle-orm";
import { inventoryClient } from "@clients/inventory-client.js";
import grpc from "@grpc/grpc-js";

const healthController = async (_req: Request, res: Response) => {
  let dbOk = false;

  try {
    await db.execute(sql`SELECT 1`);
    dbOk = true;
  } catch (error) {
    console.error("[CART SERVICE] Database health check failed:", error);
  }

  let grpcStatus = "disconnected";
  try {
    const channel = (inventoryClient as any).getChannel();
    const state = channel.getConnectivityState(false);
    if (state === grpc.connectivityState.READY || state === grpc.connectivityState.IDLE) {
      grpcStatus = "connected";
    } else if (state === grpc.connectivityState.CONNECTING) {
      grpcStatus = "connecting";
    } else if (state === grpc.connectivityState.TRANSIENT_FAILURE) {
      grpcStatus = "failed";
    }
  } catch (error) {
    console.error("[CART SERVICE] gRPC connection check failed:", error);
  }

  return res.status(200).json({
    success: true,
    message: "Cart service is healthy",
    db: dbOk ? "connected" : "disconnected",
    grpc: grpcStatus,
  });
};

export default healthController;
