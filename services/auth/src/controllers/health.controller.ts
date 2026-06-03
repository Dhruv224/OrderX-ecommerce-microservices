import { Request, Response } from "express";
import prisma from "@/lib/prisma.js";

const healthController = async (_req: Request, res: Response) => {
  let dbOk = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbOk = true;
  } catch (error) {
    console.error("[AUTH SERVICE] Database health check failed:", error);
  }

  return res.status(200).json({
    success: true,
    message: "Auth service is healthy",
    db: dbOk ? "connected" : "disconnected",
  });
};

export default healthController;
