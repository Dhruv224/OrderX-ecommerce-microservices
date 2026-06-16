import { startHttpServer, stopHttpServer } from "./http-server.js";
import { startGrpcServer, stopGrpcServer } from "./grpc-server.js";

const startServer = async (): Promise<void> => {
  try {
    await startHttpServer();
    await startGrpcServer();
  } catch (error) {
    console.log(`[CART SERVICE] Error starting server: ${error}`);
    process.exit(1);
  }
};

const exitHandler = async () => {
  try {
    await stopGrpcServer();
  } catch (error) {
    console.error("[CART SERVICE] Error stopping gRPC server:", error);
  }

  try {
    await stopHttpServer();
  } catch (error) {
    console.error("[CART SERVICE] Error stopping HTTP server:", error);
  }

  process.exit(1);
};

const shutdownHandler = (signal: string) => {
  console.log(`[CART SERVICE] Received shutdown ${signal}, shutting down`);
  void exitHandler();
};

const unexpectedErrorHandler = (error: unknown) => {
  console.log(`[CART SERVICE] Unexpected error: ${error}`);
  void exitHandler();
};

process.on("uncaughtException", unexpectedErrorHandler);
process.on("unhandledRejection", unexpectedErrorHandler);
process.on("SIGTERM", () => shutdownHandler("SIGTERM"));
process.on("SIGINT", () => shutdownHandler("SIGINT"));

await startServer();

