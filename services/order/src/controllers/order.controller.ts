import { Request, Response } from "express";
import orderService from "@services/order.service.js";

export const checkout = async (req: Request, res: Response) => {
  const { items } = req.body;

  if (!req.user?.id) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: User ID not found",
    });
  }

  const order = await orderService.checkout(req.user.id, items || []);

  return res.status(201).json({
    success: true,
    message: "Order placed successfully",
    data: order,
  });
};

export const getHistory = async (req: Request, res: Response) => {
  if (!req.user?.id) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: User ID not found",
    });
  }

  const orders = await orderService.getUserOrders(req.user.id);

  return res.status(200).json({
    success: true,
    data: orders,
  });
};

export const getById = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };

  if (!req.user?.id) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: User ID not found",
    });
  }

  const orderId = parseInt(id, 10);
  if (isNaN(orderId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid order ID format",
    });
  }

  const order = await orderService.getOrderById(orderId, req.user.id);

  return res.status(200).json({
    success: true,
    data: order,
  });
};

export const getSellerItems = async (req: Request, res: Response) => {
  if (!req.user?.id) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: Seller ID not found",
    });
  }

  const items = await orderService.getSellerOrderItems(req.user.id);

  return res.status(200).json({
    success: true,
    data: items,
  });
};

export const shipItem = async (req: Request, res: Response) => {
  const { itemId } = req.params as { itemId: string };
  const { status } = req.body;

  if (!req.user?.id) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: Seller ID not found",
    });
  }

  const id = parseInt(itemId, 10);
  if (isNaN(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid item ID format",
    });
  }

  if (typeof status !== "string") {
    return res.status(400).json({
      success: false,
      message: "Invalid status format",
    });
  }

  const updatedItem = await orderService.updateShipmentStatus(id, req.user.id, status);

  return res.status(200).json({
    success: true,
    message: `Shipment status updated to ${status}`,
    data: updatedItem,
  });
};
