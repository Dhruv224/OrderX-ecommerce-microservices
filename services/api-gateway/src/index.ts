import { startHttpServer, stopHttpServer } from "./http-server.js";

const startServer = async (): Promise<void> => {
  try {
    await startHttpServer();
  } catch (error) {
    console.log(`[API GATEWAY] Error starting server: ${error}`);
    process.exit(1);
  }
};

const exitHandler = async () => {
  try {
    await stopHttpServer();
  } catch (error) {
    console.error("[API GATEWAY] Error stopping HTTP server:", error);
  }

  process.exit(1);
};

const shutdownHandler = (signal: string) => {
  console.log(`[API GATEWAY] Received shutdown ${signal}, shutting down`);
  void exitHandler();
};

const unexpectedErrorHandler = (error: unknown) => {
  console.log(`[API GATEWAY] Unexpected error: ${error}`);
  void exitHandler();
};

process.on("uncaughtException", unexpectedErrorHandler);
process.on("unhandledRejection", unexpectedErrorHandler);
process.on("SIGTERM", () => shutdownHandler("SIGTERM"));
process.on("SIGINT", () => shutdownHandler("SIGINT"));

await startServer();

