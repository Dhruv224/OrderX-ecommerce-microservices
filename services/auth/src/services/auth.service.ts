import userRepository from "@repositories/user.repository.js";
import { HttpError } from "@utils/http-error.js";
import { hashPassword, verifyPassword } from "@utils/password.js";
import { createAuthToken } from "@utils/token.js";
import type { z } from "zod";
import type {
    loginSchema,
    registerSchema,
} from "@validators/auth.validator.js";
import { onboardSellerPaymentService, getStripeAccountStatusService } from "./payment.service.js";
import { redis } from "../lib/redis.js";
import { CACHE_KEYS } from "../constants/cache.constants.js";

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

const authService = {
    async register(input: RegisterInput) {
        const { email, pass, name, role } = input;

        const existingUser = await userRepository.findByEmail(email);
        if (existingUser) {
            throw new HttpError("User already exists", 409);
        }

        const createdUser = await userRepository.create({
            email,
            password: await hashPassword(pass),
            name,
            role,
        });

        const token = createAuthToken({
            id: createdUser.id,
            role: createdUser.role,
        });

        return { token, user: createdUser };
    },

    async login(input: LoginInput) {
        const { email, pass } = input;

        const user = await userRepository.findByEmail(email);
        if (!user) {
            throw new HttpError("Invalid credentials", 401);
        }

        const isValidPassword = await verifyPassword(pass, user.password);
        if (!isValidPassword) {
            throw new HttpError("Invalid credentials", 401);
        }

        const token = createAuthToken({
            id: user.id,
            role: user.role,
        });

        return { token };
    },

    async getProfile(userId: string) {
        const profile = await userRepository.findProfileById(userId);
        if (!profile) {
            throw new HttpError("User not found", 404);
        }

        return { user: profile };
    },

    async deleteUsers() {
        await userRepository.deleteAllUsers();
    },

    async getAllUsers() {
        const users = await userRepository.findAllUsers();
        return { users };
    },

    async onboardSeller(userId: string) {
        const user = await userRepository.findProfileById(userId);
        if (!user) {
            throw new HttpError("User not found", 404);
        }

        if (user.stripeAccountId && user.isStripeAccountVerified) {
            throw new HttpError("Seller Stripe account is already connected and verified", 400);
        }

        const { stripeAccountId, onboardingUrl } = await onboardSellerPaymentService(
            user.email,
            user.stripeAccountId || ""
        );

        if (!user.stripeAccountId) {
            await userRepository.updateStripeDetails(userId, stripeAccountId);
            try {
                await redis.del(CACHE_KEYS.SELLER_PROFILE(userId));
            } catch (err) {
                console.error(`[AUTH CACHE ERROR] Failed purging seller cache (${userId}):`, err);
            }
        }

        return { onboardingUrl };
    },

    async verifyStripeStatus(userId: string) {
        const user = await userRepository.findProfileById(userId);
        if (!user) {
            throw new HttpError("User not found", 404);
        }

        if (!user.stripeAccountId) {
            throw new HttpError("Stripe Account ID is missing", 400);
        }

        if (user.isStripeAccountVerified) {
            return { isStripeAccountVerified: true };
        }

        const isVerified = await getStripeAccountStatusService(user.stripeAccountId);

        if (isVerified) {
            await userRepository.markStripeAsVerified(userId);
            try {
                await redis.del(CACHE_KEYS.SELLER_PROFILE(userId));
            } catch (err) {
                console.error(`[AUTH CACHE ERROR] Failed purging seller cache (${userId}):`, err);
            }
        }

        return { isStripeAccountVerified: isVerified };
    },
};

export default authService;
