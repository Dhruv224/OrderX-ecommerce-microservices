import { Router } from "express";
import authRouter from "./auth.route.js";
import internalRouter from "./internal.route.js";

const router = Router();

router.use("/", authRouter);
router.use("/internal", internalRouter);

export default router;
