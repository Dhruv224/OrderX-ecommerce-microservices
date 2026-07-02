import { RequestHandler, Router } from "express";
import {
    deleteUsers,
    getProfile,
    login,
    register,
    getAllUsers,
    onboardSeller,
    verifyStripeStatus,
} from "@controllers/auth.controller.js";
import healthController from "@controllers/health.controller.js";
import { requireAuth, requireSeller } from "@middlewares/auth.middleware.js";
import { controllerGuard } from "@middlewares/controller-guard.js";
import { validate } from "@middlewares/validate.middleware.js";
import { loginSchema, registerSchema } from "@validators/auth.validator.js";

type AuthRouteDefinition = {
    method: "get" | "post" | "delete";
    path: string;
    middlewares: RequestHandler[];
};

const authRouter = Router();

const routes: AuthRouteDefinition[] = [
    {
        method: "get",
        path: "/health",
        middlewares: [controllerGuard(healthController)],
    },
    {
        method: "post",
        path: "/register",
        middlewares: [validate(registerSchema), controllerGuard(register)],
    },
    {
        method: "post",
        path: "/login",
        middlewares: [validate(loginSchema), controllerGuard(login)],
    },
    {
        method: "get",
        path: "/profile",
        middlewares: [requireAuth, controllerGuard(getProfile)],
    },
    {
        method: "get",
        path: "/users",
        middlewares: [requireAuth, controllerGuard(getAllUsers)],
    },
    {
        method: "delete",
        path: "/users",
        middlewares: [requireAuth, controllerGuard(deleteUsers)],
    },
    {
        method: "post",
        path: "/connect/onboard",
        middlewares: [requireAuth, requireSeller, controllerGuard(onboardSeller)],
    },
    {
        method: "get",
        path: "/connect/verify-stripe-status",
        middlewares: [requireAuth, requireSeller, controllerGuard(verifyStripeStatus)],
    },
];

routes.forEach(({ method, path, middlewares }) => {
    authRouter[method](path, ...middlewares);
});

export default authRouter;
