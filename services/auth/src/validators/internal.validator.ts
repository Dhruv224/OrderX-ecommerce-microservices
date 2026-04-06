import { z } from "zod";

export const batchUserIdsSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(50),
});
