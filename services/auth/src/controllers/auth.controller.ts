import { Request, Response } from "express";
import authService from "@services/auth.service.js";
import type {
    loginSchema,
    registerSchema,
} from "@validators/auth.validator.js";
import { HttpError } from "@utils/http-error.js";
import type { z } from "zod";

export const register = async (req: Request, res: Response) => {
    const body = req.body as z.infer<typeof registerSchema>;
    const result = await authService.register(body);

    return res.status(201).json({
        success: true,
        message: "User registered successfully",
        data: result,
    });
};

export const login = async (req: Request, res: Response) => {
    const body = req.body as z.infer<typeof loginSchema>;
    const result = await authService.login(body);

    return res.status(200).json({
        success: true,
        message: "Login successful",
        data: result,
    });
};

export const getProfile = async (req: Request, res: Response) => {
    if (!req.user) {
        throw new HttpError("Unauthorized", 401);
    }

    const result = await authService.getProfile(req.user.id);

    return res.status(200).json({
        success: true,
        message: "Profile fetched successfully",
        data: result,
    });
};

export const deleteUsers = async (req: Request, res: Response) => {
    if (!req.user) {
        throw new HttpError("Unauthorized", 401);
    }

    await authService.deleteUsers();

    return res.status(200).json({
        success: true,
        message: "Users deleted successfully",
    });
};

export const getAllUsers = async (req: Request, res: Response) => {
    if (!req.user) {
        throw new HttpError("Unauthorized", 401);
    }

    const result = await authService.getAllUsers();

    return res.status(200).json({
        success: true,
        message: "Users fetched successfully",
        data: result,
    });
};

export const onboardSeller = async (req: Request, res: Response) => {
    if (!req.user) {
        throw new HttpError("Unauthorized", 401);
    }

    const result = await authService.onboardSeller(req.user.id);

    return res.status(200).json({
        success: true,
        message: "Stripe onboarding URL generated successfully",
        data: result,
    });
};

export const verifyStripeStatus = async (req: Request, res: Response) => {
    if (!req.user) {
        throw new HttpError("Unauthorized", 401);
    }

    const result = await authService.verifyStripeStatus(req.user.id);

    return res.status(200).json({
        success: true,
        message: "Stripe connection status retrieved successfully",
        data: result,
    });
};
