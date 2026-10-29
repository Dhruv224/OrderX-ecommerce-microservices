import mongoose, { Schema, type Model } from "mongoose";

export type ProductStatus = "draft" | "active" | "archived";

export type ProductAttrs = {
  name: string;
  description: string;
  price: number;
  category: string;
  status: ProductStatus;
  stock: number;
  sellerId: string;
};

const productSchema = new Schema<ProductAttrs>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["draft", "active", "archived"],
      default: "active",
      index: true,
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    sellerId: {
      type: String,
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

// Fallback Text & Compound Indexes for non-Atlas MongoDB environments
productSchema.index(
  { name: "text", description: "text", category: "text" },
  { weights: { name: 10, category: 5, description: 1 }, name: "product_text_fallback_index" }
);
productSchema.index({ category: 1, price: 1, stock: 1 });
productSchema.index({ name: 1 });


productSchema.pre("validate", function (next) {
  if (this.name) this.name = this.name.trim();
  if (this.description) this.description = this.description.trim();
  if (this.category) this.category = this.category.trim();

  next();
});

productSchema.pre("save", function (next) {
  if (typeof this.price === "number") {
    this.price = Math.round(this.price * 100) / 100;
  }
  if (typeof this.stock === "number") {
    this.stock = Math.floor(this.stock);
  }
  next();
});

export const Product: Model<ProductAttrs> =
  (mongoose.models.Product as Model<ProductAttrs> | undefined) ??
  mongoose.model<ProductAttrs>("Product", productSchema);
