import mongoose from "mongoose";
import env from "@config/env.js";
import { ensureProductSearchIndexes } from "@config/search-index.config.js";

export const connectDb = async (): Promise<void> => {
  await mongoose.connect(env.MONGODB_URI);
  console.log("[INVENTORY SERVICE] Connected to MongoDB");

  await ensureProductSearchIndexes();
};

export const disconnectDb = async (): Promise<void> => {
  await mongoose.disconnect();
  console.log("[INVENTORY SERVICE] Disconnected from MongoDB");
};

