import mongoose from "mongoose";
import { Request, Response } from "express";

const healthController = (_req: Request, res: Response) => {
  const dbOk = mongoose.connection.readyState === 1;

  return res.status(200).json({
    success: true,
    message: "Inventory service is healthy",
    db: dbOk ? "connected" : "disconnected",
  });
};

export default healthController;
