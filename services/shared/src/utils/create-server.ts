import http, { Server } from "http";
import { Express } from "express";

export const createServer = (
  app: Express,
  port: number,
  serviceName: string
): void => {
  let server: Server;

  const startServer = async (): Promise<void> => {
    try {
      server = http.createServer(app);

      server.listen(port, () => {
        console.log(`[${serviceName}] is running on port ${port}`);
      });
    } catch (error) {
      console.log(`[${serviceName}] Error starting server: ${error}`);
    }
  };

  const exitHandler = () => {
    if (!server) {
      process.exit(1);
    }

    server.close(() => {
      console.log(`[${serviceName}] closed`);
      process.exit(1);
    });
  };

  const shutdownHandler = (signal: string) => {
    console.log(`[${serviceName}] Received shutdown ${signal}, shutting down`);
    exitHandler();
  };

  const unexpectedErrorHandler = (error: unknown) => {
    console.log(`[${serviceName}] Unexpected error: ${error}`);
    exitHandler();
  };

  process.on("uncaughtException", unexpectedErrorHandler);
  process.on("unhandledRejection", unexpectedErrorHandler);
  process.on("SIGTERM", () => shutdownHandler("SIGTERM"));
  process.on("SIGINT", () => shutdownHandler("SIGINT"));

  startServer();
};
