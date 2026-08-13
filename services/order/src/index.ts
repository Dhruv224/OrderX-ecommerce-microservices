import { startHttpServer, stopHttpServer } from "./http-server.js";
import { rabbitmq } from "./lib/rabbitMq.js";
import { orderTopology } from "./config/rabbitmq.topology.js";
import { registerOrderSubscribers } from "./subscribers/order.subscriber.js";
import { startOutboxWorker, stopOutboxWorker } from "./workers/outbox.worker.js";
import env from "./config/env.js";

const startServer = async (): Promise<void> => {
  try {
    rabbitmq.initialize(env.RABBITMQ_URI, orderTopology);
    await registerOrderSubscribers();
    startOutboxWorker(30000);

    await startHttpServer();
  } catch (error) {
    console.log(`[ORDER SERVICE] Error starting server: ${error}`);
    process.exit(1);
  }
};

const exitHandler = async () => {
  stopOutboxWorker();

  try {
    await rabbitmq.close();
  } catch (error) {
    console.error("[ORDER SERVICE] Error closing RabbitMQ connection:", error);
  }

  try {
    await stopHttpServer();
  } catch (error) {
    console.error("[ORDER SERVICE] Error stopping HTTP server:", error);
  }

  process.exit(1);
};

const shutdownHandler = (signal: string) => {
  console.log(`[ORDER SERVICE] Received shutdown ${signal}, shutting down`);
  void exitHandler();
};

const unexpectedErrorHandler = (error: unknown) => {
  console.log(`[ORDER SERVICE] Unexpected error: ${error}`);
  void exitHandler();
};

process.on("uncaughtException", unexpectedErrorHandler);
process.on("unhandledRejection", unexpectedErrorHandler);
process.on("SIGTERM", () => shutdownHandler("SIGTERM"));
process.on("SIGINT", () => shutdownHandler("SIGINT"));

await startServer();
