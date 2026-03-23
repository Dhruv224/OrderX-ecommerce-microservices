import { RequestHandler, Router } from "express";
import { getProfile, login, register } from "@controllers/auth.controller.js";
import { requireAuth } from "@middlewares/auth.middleware.js";
import { controllerGuard } from "@middlewares/controller-guard.js";
import { validate } from "@middlewares/validate.middleware.js";
import { loginSchema, registerSchema } from "@validators/auth.validator.js";

type AuthRouteDefinition = {
  method: "get" | "post";
  path: string;
  middlewares: RequestHandler[];
};

const authRouter = Router();

const routes: AuthRouteDefinition[] = [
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
];

routes.forEach(({ method, path, middlewares }) => {
  authRouter[method](path, ...middlewares);
});

export default authRouter;
