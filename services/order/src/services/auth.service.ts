import axios from "axios";
import env from "@config/env.js";

export type SellerInfo = {
  id: string;
  email: string;
  createdAt: string;
  stripeAccountId?: string | null;
};

const authApi = axios.create({
  baseURL: `${env.AUTH_SERVICE_URL}/api/auth/internal`,
  headers: { "x-internal-api-key": env.INTERNAL_API_KEY },
});

export const authClient = {
  async getSellersByIds(ids: string[]): Promise<Record<string, SellerInfo>> {
    if (ids.length === 0) return {};

    const { data } = await authApi.post("/users/batch", { ids });
    return data.data as Record<string, SellerInfo>;
  },
};
