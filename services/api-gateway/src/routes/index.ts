import { Router } from "express";
import gatewayRouter from "./gateway.route.js";

const router = Router();

router.use("/", gatewayRouter);

export default router;
