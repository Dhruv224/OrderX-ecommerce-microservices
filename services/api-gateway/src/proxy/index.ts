import { createProxyMiddleware, Options } from "http-proxy-middleware";
import env from "@config/env.js";

const proxyOptions = (target: string): Options => ({
  target,
  changeOrigin: false,
  on: {
    error: (err, _req, res) => {
      console.log(`[API GATEWAY] Proxy error`, err);
      if ("writeHead" in res && typeof res.writeHead === "function") {
        (res as import("http").ServerResponse)
          .writeHead(502, { "Content-Type": "application/json" })
          .end(
            JSON.stringify({ success: false, message: "Service unavailable" })
          );
      }
    },
  },
});

export const authProxy = createProxyMiddleware(
  proxyOptions(env.AUTH_SERVICE_URL)
);

export const inventoryProxy = createProxyMiddleware(
  proxyOptions(env.INVENTORY_SERVICE_URL)
);

export const cartProxy = createProxyMiddleware(
  proxyOptions(env.CART_SERVICE_URL)
);

export const orderProxy = createProxyMiddleware(
  proxyOptions(env.ORDER_SERVICE_URL)
);

export const paymentProxy = createProxyMiddleware(
  proxyOptions(env.PAYMENT_SERVICE_URL)
);

