import userRepository from "@repositories/user.repository.js";
import { HttpError } from "@utils/http-error.js";
import { hashPassword, verifyPassword } from "@utils/password.js";
import { createAuthToken } from "@utils/token.js";
import type { z } from "zod";
import type {
  loginSchema,
  registerSchema,
} from "@validators/auth.validator.js";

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
};

export default authService;
