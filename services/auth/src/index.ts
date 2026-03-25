import { createServer } from "@ecom/shared";
import app from "@/app.js";
import env from "@config/env.js";

createServer(app, env.PORT, "AUTH SERVICE");
