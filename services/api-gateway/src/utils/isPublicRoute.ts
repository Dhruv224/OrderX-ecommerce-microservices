import { PUBLIC_ROUTES } from "@config/publicRoutes.js";

/**
 * Checks whether a request method + path matches any public route.
 * - Exact path entries match literally (e.g. `/products`).
 * - Entries ending with `/` act as prefixes (e.g. `/products/` matches `/products/123`).
 * - `/health` matches any path ending in `/health` (e.g. `/auth/health`).
 */
export const isPublicRoute = (method: string, path: string): boolean => {
  const upperMethod = method.toUpperCase();

  return PUBLIC_ROUTES.some((route) => {
    if (route.method !== upperMethod) return false;

    if (route.path.endsWith("/")) {
      return path === route.path.slice(0, -1) || path.startsWith(route.path);
    }

    return path === route.path || path.endsWith(route.path);
  });
};
