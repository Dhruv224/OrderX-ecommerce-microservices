import type { Request, Response } from "express";
import { db } from "@/db/index.js";
import { sql } from "drizzle-orm";

const healthController = async (_req: Request, res: Response) => {
  let dbOk = false;

  try {
    await db.execute(sql`SELECT 1`);
    dbOk = true;
  } catch (error) {
    console.error("[CART SERVICE] Database health check failed:", error);
  }

  return res.status(200).json({
    success: true,
    message: "Cart service is healthy",
    db: dbOk ? "connected" : "disconnected",
  });
};

export default healthController;
