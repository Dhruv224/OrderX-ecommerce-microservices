import { Request, Response } from "express";

const healthController = (_req: Request, res: Response) => {
  return res.status(200).json({
    success: true,
    message: "Auth service is healthy",
  });
};

export default healthController;
