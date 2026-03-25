import http, { Server } from "http";
import app from "@/app.js";
import env from "@config/env.js";

let server: Server;
const PORT = env.PORT;

const startServer = async (): Promise<void> => {
  try {
    server = http.createServer(app);

    server.listen(PORT, () => {
      console.log(`[API GATEWAY] is running on port ${PORT}`);
    });
  } catch (error) {
    console.log(`[API GATEWAY] Error starting server: ${error}`);
  }
};

const exitHandler = () => {
  if (!server) {
    process.exit(1);
  }

  server.close(() => {
    console.log("[API GATEWAY] closed");
    process.exit(1);
  });
};

const shutdownHandler = (signal: string) => {
  console.log(`[API GATEWAY] Received shutdown ${signal}, shutting down`);
  exitHandler();
};

const unexpectedErrorHandler = (error: unknown) => {
  console.log(`[API GATEWAY] Unexpected error: ${error}`);
  exitHandler();
};

process.on("uncaughtException", unexpectedErrorHandler);
process.on("unhandledRejection", unexpectedErrorHandler);
process.on("SIGTERM", () => shutdownHandler("SIGTERM"));
process.on("SIGINT", () => shutdownHandler("SIGINT"));

await startServer();
