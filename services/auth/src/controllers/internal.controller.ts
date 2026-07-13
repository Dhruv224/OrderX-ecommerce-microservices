import { Request, Response } from "express";
import userRepository from "@repositories/user.repository.js";
import type { z } from "zod";
import type { batchUserIdsSchema } from "@validators/internal.validator.js";

export const getUsersByIds = async (req: Request, res: Response) => {
  const { ids } = req.body as z.infer<typeof batchUserIdsSchema>;

  const users = await userRepository.findProfilesByIds(ids);

  const map: Record<
    string,
    { id: string; email: string; name: string | null; stripeAccountId?: string | null; createdAt: Date }
  > = {};
  for (const user of users) {
    map[user.id] = {
      id: user.id,
      email: user.email,
      name: user.name,
      stripeAccountId: user.stripeAccountId || null,
      createdAt: user.createdAt,
    };
  }

  return res.status(200).json({ success: true, data: map });
};
