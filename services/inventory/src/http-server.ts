import http, { Server } from "http";
import app from "@/app.js";
import env from "@config/env.js";

let server: Server | null = null;
const PORT = env.PORT;

/**
 * Initializes and starts the HTTP server.
 */
export function startHttpServer(): Promise<void> {
  return new Promise((resolve, reject) => {
    server = http.createServer(app);
    server.listen(PORT, () => {
      console.log(`[INVENTORY SERVICE] HTTP server running on port ${PORT}`);
      resolve();
    });
    server.on("error", (error) => {
      reject(error);
    });
  });
}

/**
 * Gracefully shuts down the HTTP server.
 */
export function stopHttpServer(): Promise<void> {
  return new Promise((resolve) => {
    if (server) {
      server.close(() => {
        console.log("[INVENTORY SERVICE] HTTP server stopped");
        resolve();
      });
    } else {
      resolve();
    }
  });
}
