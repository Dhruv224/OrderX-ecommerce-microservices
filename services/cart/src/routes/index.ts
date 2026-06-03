import { Router } from "express";
import cartRouter from "./cart.route.js";

const router = Router();

router.use("/", cartRouter);

export default router;
