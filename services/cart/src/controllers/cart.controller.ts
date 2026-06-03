import { Request, Response } from "express";
import cartService from "@services/cart.service.js";

export const addItem = async (req: Request, res: Response) => {
  const { productId, quantity, sellerId } = req.body;
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: User ID not found",
    });
  }

  try {
    const item = await cartService.addItem({
      userId,
      productId,
      quantity,
      sellerId,
    });

    return res.status(201).json({
      success: true,
      message: "Item added to cart successfully",
      data: item,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Error adding item to cart: ${error instanceof Error ? error.message : error}`,
    });
  }
};

export const getCart = async (req: Request, res: Response) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: User ID not found",
    });
  }

  try {
    const items = await cartService.getCart(userId);

    return res.status(200).json({
      success: true,
      message: "Retrieved cart items successfully",
      data: {
        userId,
        items,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Error retrieving cart: ${error instanceof Error ? error.message : error}`,
    });
  }
};

export const updateItem = async (req: Request, res: Response) => {
  const { productId } = req.params as { productId: string };
  const { quantity } = req.body;
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: User ID not found",
    });
  }

  try {
    const item = await cartService.updateItem(userId, productId, quantity);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found in cart",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Updated cart item successfully",
      data: item,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Error updating cart item: ${error instanceof Error ? error.message : error}`,
    });
  }
};

export const removeItem = async (req: Request, res: Response) => {
  const { productId } = req.params as { productId: string };
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: User ID not found",
    });
  }

  try {
    const item = await cartService.removeItem(userId, productId);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found in cart",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Removed item from cart successfully",
      data: item,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Error removing cart item: ${error instanceof Error ? error.message : error}`,
    });
  }
};

export const clearCart = async (req: Request, res: Response) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: User ID not found",
    });
  }

  try {
    await cartService.clearCart(userId);

    return res.status(200).json({
      success: true,
      message: "Cleared cart successfully",
      data: {
        userId,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Error clearing cart: ${error instanceof Error ? error.message : error}`,
    });
  }
};
