import { connectDb, disconnectDb } from "@lib/db.js";
import { startGrpcServer, stopGrpcServer } from "./grpc-server.js";
import { startHttpServer, stopHttpServer } from "./http-server.js";

const startServer = async (): Promise<void> => {
  try {
    await connectDb();
    console.log("[INVENTORY SERVICE] Connected to MongoDB");

    await startGrpcServer();
    await startHttpServer();
  } catch (error) {
    console.log(`[INVENTORY SERVICE] Error starting server: ${error}`);
    process.exit(1);
  }
};

const exitHandler = async () => {
  try {
    await stopGrpcServer();
  } catch (error) {
    console.error("[INVENTORY SERVICE] Error stopping gRPC server:", error);
  }

  try {
    await stopHttpServer();
  } catch (error) {
    console.error("[INVENTORY SERVICE] Error stopping HTTP server:", error);
  }

  try {
    await disconnectDb();
    console.log("[INVENTORY SERVICE] Disconnected from MongoDB");
  } catch (error) {
    // Ignore error
  }

  process.exit(1);
};

const shutdownHandler = (signal: string) => {
  console.log(`[INVENTORY SERVICE] Received shutdown ${signal}, shutting down`);
  void exitHandler();
};

const unexpectedErrorHandler = (error: unknown) => {
  console.log(`[INVENTORY SERVICE] Unexpected error: ${error}`);
  void exitHandler();
};

process.on("uncaughtException", unexpectedErrorHandler);
process.on("unhandledRejection", unexpectedErrorHandler);
process.on("SIGTERM", () => shutdownHandler("SIGTERM"));
process.on("SIGINT", () => shutdownHandler("SIGINT"));

await startServer();

