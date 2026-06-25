import { startHttpServer, stopHttpServer } from "./http-server.js";
import { startGrpcServer, stopGrpcServer } from "./grpc-server.js";

const startServer = async (): Promise<void> => {
  try {
    await startHttpServer();
    await startGrpcServer();
  } catch (error) {
    console.log(`[PAYMENT SERVICE] Error starting server: ${error}`);
    process.exit(1);
  }
};

const exitHandler = async () => {
  try {
    await stopGrpcServer();
  } catch (error) {
    console.error("[PAYMENT SERVICE] Error stopping gRPC server:", error);
  }

  try {
    await stopHttpServer();
  } catch (error) {
    console.error("[PAYMENT SERVICE] Error stopping HTTP server:", error);
  }

  process.exit(1);
};

const shutdownHandler = (signal: string) => {
  console.log(`[PAYMENT SERVICE] Received shutdown ${signal}, shutting down`);
  void exitHandler();
};

const unexpectedErrorHandler = (error: unknown) => {
  console.log(`[PAYMENT SERVICE] Unexpected error: ${error}`);
  void exitHandler();
};

process.on("uncaughtException", unexpectedErrorHandler);
process.on("unhandledRejection", unexpectedErrorHandler);
process.on("SIGTERM", () => shutdownHandler("SIGTERM"));
process.on("SIGINT", () => shutdownHandler("SIGINT"));

await startServer();
