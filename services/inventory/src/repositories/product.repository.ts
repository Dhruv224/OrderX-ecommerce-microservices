import { Product } from "@models/product.model.js";

export type CreateProductRecordInput = {
  name: string;
  description: string;
  price: number;
  category: string;
  stock: number;
  sellerId: string;
};

export type UpdateProductRecordInput = Partial<
  Omit<CreateProductRecordInput, "sellerId">
>;

const productRepository = {
  create(data: CreateProductRecordInput) {
    return Product.create(data);
  },

  findPageBySeller(sellerId: string, skip: number, limit: number) {
    return Product.find({ sellerId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
  },

  countBySeller(sellerId: string) {
    return Product.countDocuments({ sellerId });
  },

  findByIdAndSeller(productId: string, sellerId: string) {
    return Product.findOne({ _id: productId, sellerId }).lean();
  },

  updateByIdAndSeller(
    productId: string,
    sellerId: string,
    patch: UpdateProductRecordInput
  ) {
    return Product.findOneAndUpdate(
      { _id: productId, sellerId },
      { $set: patch },
      { new: true, runValidators: true }
    ).lean();
  },

  deleteByIdAndSeller(productId: string, sellerId: string) {
    return Product.findOneAndDelete({ _id: productId, sellerId }).lean();
  },

  findPage(skip: number, limit: number) {
    return Product.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
  },

  countAll() {
    return Product.countDocuments();
  },

  findById(productId: string) {
    return Product.findById(productId).lean();
  },

  findByIds(productIds: string[]) {
    return Product.find({ _id: { $in: productIds } }).lean();
  },
};

export default productRepository;
