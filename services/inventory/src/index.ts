import http, { Server } from "http";
import app from "@/app.js";
import env from "@config/env.js";
import { connectDb, disconnectDb } from "@lib/db.js";

let server: Server;
const PORT = env.PORT;

const startServer = async (): Promise<void> => {
  try {
    await connectDb();
    console.log("[INVENTORY SERVICE] Connected to MongoDB");

    server = http.createServer(app);

    server.listen(PORT, () => {
      console.log(`[INVENTORY SERVICE] is running on port ${PORT}`);
    });
  } catch (error) {
    console.log(`[INVENTORY SERVICE] Error starting server: ${error}`);
    process.exit(1);
  }
};

const exitHandler = async () => {
  if (!server) {
    await disconnectDb().catch(() => undefined);
    process.exit(1);
  }

  server.close(async () => {
    await disconnectDb().catch(() => undefined);
    console.log("[INVENTORY SERVICE] closed");
    process.exit(1);
  });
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
