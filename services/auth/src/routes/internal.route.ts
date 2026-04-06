import { Router } from "express";
import { getUsersByIds } from "@controllers/internal.controller.js";
import { controllerGuard } from "@middlewares/controller-guard.js";
import { requireInternalKey } from "@middlewares/internal-auth.middleware.js";
import { validate } from "@middlewares/validate.middleware.js";
import { batchUserIdsSchema } from "@validators/internal.validator.js";

const internalRouter = Router();

internalRouter.use(requireInternalKey);

internalRouter.post(
  "/users/batch",
  validate(batchUserIdsSchema),
  controllerGuard(getUsersByIds)
);

export default internalRouter;
