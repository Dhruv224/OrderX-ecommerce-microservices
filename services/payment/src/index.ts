import { startHttpServer, stopHttpServer } from "./http-server.js";
import { startGrpcServer, stopGrpcServer } from "./grpc-server.js";
import { rabbitmq } from "./lib/rabbitMq.js";
import { paymentTopology } from "./config/rabbitmq.topology.js";
import { registerPaymentSubscribers } from "./subscribers/payment.subscriber.js";
import env from "./config/env.js";

const startServer = async (): Promise<void> => {
  try {
    rabbitmq.initialize(env.RABBITMQ_URI, paymentTopology);
    await registerPaymentSubscribers();

    await startHttpServer();
    await startGrpcServer();
  } catch (error) {
    console.log(`[PAYMENT SERVICE] Error starting server: ${error}`);
    process.exit(1);
  }
};

const exitHandler = async () => {
  try {
    await rabbitmq.close();
  } catch (error) {
    console.error("[PAYMENT SERVICE] Error closing RabbitMQ connection:", error);
  }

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
