import { Product, type ProductStatus } from "@models/product.model.js";

export type CreateProductRecordInput = {
  name: string;
  description: string;
  price: number;
  category: string;
  status?: ProductStatus;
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

  deductStock(productId: string, quantity: number) {
    return Product.findOneAndUpdate(
      { _id: productId, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
      { new: true }
    ).lean();
  },

  restoreStock(productId: string, quantity: number) {
    return Product.updateOne({ _id: productId }, { $inc: { stock: quantity } });
  },

  /**
   * Fast Autocomplete / Typeahead Search
   * Attempts Atlas $search stage with autocomplete operator (edgeGram).
   * Falls back to indexed regex search on standard MongoDB dev environment.
   */
  async autocomplete(q: string, limit: number) {
    const searchIndexName = "product_search_index";
    const normalizedLimit = Number(limit) || 10;

    try {
      const results = await Product.aggregate([
        {
          $search: {
            index: searchIndexName,
            autocomplete: {
              query: q,
              path: "name",
              tokenOrder: "any",
              fuzzy: {
                maxEdits: 2,
                prefixLength: 1,
              },
            },
          },
        },
        { $limit: normalizedLimit },
        {
          $project: {
            name: 1,
            category: 1,
            price: 1,
            stock: 1,
            score: { $meta: "searchScore" },
          },
        },
      ]);

      return results;
    } catch {
      // Fall through to standard regex search fallback ONLY on Atlas runtime error
    }

    // Fallback for standard local MongoDB
    return Product.find(
      { name: { $regex: q, $options: "i" } },
      { name: 1, category: 1, price: 1, stock: 1 }
    )
      .limit(normalizedLimit)
      .lean();
  },

  /**
   * Full Product Search with Compound Filters, Range, Sorting, & Pagination
   */
  async search(params: {
    q?: string;
    category?: string;
    sellerId?: string;
    status?: string;
    minPrice?: number;
    maxPrice?: number;
    inStockOnly?: boolean;
    sort: "relevance" | "price_asc" | "price_desc" | "newest";
    skip: number;
    limit: number;
  }) {
    const {
      q,
      category,
      sellerId,
      status,
      minPrice,
      maxPrice,
      inStockOnly,
      sort,
      skip,
      limit,
    } = params;
    const normalizedSkip = Number(skip) || 0;
    const normalizedLimit = Number(limit) || 20;
    const normalizedMinPrice =
      minPrice !== undefined ? Number(minPrice) : undefined;
    const normalizedMaxPrice =
      maxPrice !== undefined ? Number(maxPrice) : undefined;
    const normalizedInStockOnly = Boolean(inStockOnly);
    const searchIndexName = "product_search_index";
    const hasQuery = Boolean(q && q.trim().length > 0);

    // Attempt Atlas Compound $search Pipeline
    try {
      const compoundClause: any = {
        filter: [],
      };

      if (category) {
        compoundClause.filter.push({
          equals: { path: "category", value: category },
        });
      }

      if (sellerId) {
        compoundClause.filter.push({
          equals: { path: "sellerId", value: sellerId },
        });
      }

      if (status) {
        compoundClause.filter.push({
          equals: { path: "status", value: status },
        });
      }

      if (
        normalizedMinPrice !== undefined ||
        normalizedMaxPrice !== undefined
      ) {
        const rangeObj: any = { path: "price" };
        if (normalizedMinPrice !== undefined) rangeObj.gte = normalizedMinPrice;
        if (normalizedMaxPrice !== undefined) rangeObj.lte = normalizedMaxPrice;
        compoundClause.filter.push({ range: rangeObj });
      }

      if (normalizedInStockOnly) {
        compoundClause.filter.push({
          range: { path: "stock", gt: 0 },
        });
      }

      if (hasQuery) {
        compoundClause.must = [
          {
            text: {
              query: q!.trim(),
              path: ["name", "description"],
              fuzzy: { maxEdits: 2 },
            },
          },
        ];
      }

      // Determine Sort Pipeline for Atlas Search
      let sortStage: any;
      if (sort === "price_asc") {
        sortStage = { $sort: { price: 1 } };
      } else if (sort === "price_desc") {
        sortStage = { $sort: { price: -1 } };
      } else if (sort === "newest") {
        sortStage = { $sort: { createdAt: -1 } };
      } else if (sort === "relevance" && hasQuery) {
        sortStage = {
          $sort: {
            score: {
              $meta: "searchScore",
            },
          },
        };
      } else {
        sortStage = {
          $sort: {
            createdAt: -1,
          },
        };
      }

      const projectFields: any = {
        name: 1,
        description: 1,
        price: 1,
        category: 1,
        status: 1,
        stock: 1,
        sellerId: 1,
        createdAt: 1,
      };

      if (hasQuery) {
        projectFields.score = { $meta: "searchScore" };
      }

      const pipeline: any[] = [
        {
          $search: {
            index: searchIndexName,
            compound: compoundClause,
          },
        },
        {
          $facet: {
            items: [
              sortStage,
              { $skip: normalizedSkip },
              { $limit: normalizedLimit },
              { $project: projectFields },
            ],
            totalCount: [{ $count: "count" }],
          },
        },
      ];

      const [facetResult] = await Product.aggregate(pipeline);
      const items = facetResult?.items || [];
      const total = facetResult?.totalCount?.[0]?.count || 0;

      return { items, total };
    } catch {
      // Fall through to Mongoose fallback ONLY if Atlas aggregation throws runtime error
    }

    // Standard Mongoose Search Fallback
    const filter: any = {};
    if (category) filter.category = category;
    if (sellerId) filter.sellerId = sellerId;
    if (status) filter.status = status;

    if (normalizedMinPrice !== undefined || normalizedMaxPrice !== undefined) {
      filter.price = {};
      if (normalizedMinPrice !== undefined)
        filter.price.$gte = normalizedMinPrice;
      if (normalizedMaxPrice !== undefined)
        filter.price.$lte = normalizedMaxPrice;
    }

    if (normalizedInStockOnly) {
      filter.stock = { $gt: 0 };
    }

    if (hasQuery) {
      filter.$text = { $search: q!.trim() };
    }

    let sortOptions: any = { createdAt: -1 };
    if (sort === "price_asc") {
      sortOptions = { price: 1 };
    } else if (sort === "price_desc") {
      sortOptions = { price: -1 };
    } else if (sort === "newest") {
      sortOptions = { createdAt: -1 };
    } else if (sort === "relevance") {
      sortOptions = hasQuery
        ? { score: { $meta: "textScore" } }
        : { createdAt: -1 };
    }

    const projection = hasQuery ? { score: { $meta: "textScore" } } : {};

    const [items, total] = await Promise.all([
      Product.find(filter, projection)
        .sort(sortOptions)
        .skip(normalizedSkip)
        .limit(normalizedLimit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    return { items, total };
  },
};

export default productRepository;
