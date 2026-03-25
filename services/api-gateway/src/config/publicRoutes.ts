type HttpMethod = "GET" | "POST";

interface PublicRoute {
  method: HttpMethod;
  path: string;
}

export const PUBLIC_ROUTES: PublicRoute[] = [
  { method: "POST", path: "/auth/register" },
  { method: "POST", path: "/auth/login" },

  { method: "GET", path: "/products" },
  { method: "GET", path: "/products/" },

  { method: "GET", path: "/health" },
];
