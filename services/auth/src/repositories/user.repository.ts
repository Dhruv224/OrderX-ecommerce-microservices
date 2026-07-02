import prisma from "@/lib/prisma.js";
import { Role } from "@/generated/prisma/enums.js";

export type UserProfile = {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  stripeAccountId?: string | null;
  isStripeAccountVerified?: boolean;
  createdAt: Date;
  updatedAt: Date;
};

type CreateUserInput = {
  email: string;
  password: string;
  name?: string;
  role?: Role;
};

const profileSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  stripeAccountId: true,
  isStripeAccountVerified: true,
  createdAt: true,
  updatedAt: true,
} as const;

const userRepository = {
  findByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
    });
  },

  create(data: CreateUserInput) {
    return prisma.user.create({
      data,
      select: profileSelect,
    });
  },

  findProfileById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: profileSelect,
    });
  },

  updateStripeDetails(id: string, stripeAccountId: string) {
    return prisma.user.update({
      where: { id },
      data: { stripeAccountId },
      select: profileSelect,
    });
  },

  markStripeAsVerified(id: string) {
    return prisma.user.update({
      where: { id },
      data: { isStripeAccountVerified: true },
      select: profileSelect,
    });
  },

  deleteAllUsers() {
    return prisma.user.deleteMany({
      where: {},
    });
  },

  findProfilesByIds(ids: string[]) {
    return prisma.user.findMany({
      where: { id: { in: ids } },
      select: profileSelect,
    });
  },

  findAllUsers() {
    return prisma.user.findMany({
      select: profileSelect,
    });
  },
};

export default userRepository;
