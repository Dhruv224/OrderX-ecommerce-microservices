import mongoose from "mongoose";

export const PRODUCT_SEARCH_INDEX_NAME = "product_search_index";

export const PRODUCT_SEARCH_INDEX_DEFINITION = {
  name: PRODUCT_SEARCH_INDEX_NAME,
  definition: {
    mappings: {
      dynamic: false,
      fields: {
        name: [
          {
            type: "string",
          },
          {
            type: "autocomplete",
            tokenization: "edgeGram",
            minGrams: 2,
            maxGrams: 15,
          },
        ],
        description: {
          type: "string",
        },
        category: {
          type: "token",
        },
        status: {
          type: "token",
        },
        sellerId: {
          type: "token",
        },
        price: {
          type: "number",
        },
        stock: {
          type: "number",
        },
        createdAt: {
          type: "date",
        },
        updatedAt: {
          type: "date",
        },
      },
    },
  },
};

/**
 * Programmatically ensures that the MongoDB Atlas Search Index is created.
 * Catches and logs errors gracefully when running on local standard MongoDB instances.
 */
export const ensureProductSearchIndexes = async (): Promise<void> => {
  try {
    const db = mongoose.connection.db;
    if (!db) {
      console.warn("[SEARCH INDEX] Database connection not ready yet.");
      return;
    }

    const collection = db.collection("products");

    // Check existing search indexes if driver supports it
    if (typeof collection.listSearchIndexes === "function") {
      const cursor = collection.listSearchIndexes();
      const existingIndexes = await cursor.toArray();

      const indexExists = existingIndexes.some(
        (idx: { name?: string }) => idx.name === PRODUCT_SEARCH_INDEX_NAME
      );

      if (indexExists) {
        console.log(
          `[SEARCH INDEX] Atlas Search index '${PRODUCT_SEARCH_INDEX_NAME}' already exists.`
        );
        return;
      }
    }

    if (typeof collection.createSearchIndex === "function") {
      console.log(
        `[SEARCH INDEX] Creating Atlas Search index '${PRODUCT_SEARCH_INDEX_NAME}'...`
      );
      await collection.createSearchIndex(PRODUCT_SEARCH_INDEX_DEFINITION);
      console.log(
        `[SEARCH INDEX] Successfully triggered Atlas Search index creation for '${PRODUCT_SEARCH_INDEX_NAME}'.`
      );
    } else {
      console.log(
        "[SEARCH INDEX] Driver/environment does not support collection.createSearchIndex (Standard MongoDB dev environment)."
      );
    }
  } catch (error: any) {
    // MongoDB Atlas Search creation might throw CommandNotSupported on standalone local MongoDB.
    if (
      error?.codeName === "CommandNotSupported" ||
      error?.message?.includes("not supported") ||
      error?.message?.includes("no such command")
    ) {
      console.log(
        "[SEARCH INDEX] Atlas Search index creation skipped (Local MongoDB instance detected)."
      );
    } else {
      console.error(
        "[SEARCH INDEX] Note on Atlas Search index creation:",
        error?.message || error
      );
    }
  }
};
