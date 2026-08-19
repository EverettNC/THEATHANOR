import { createMiddleware } from "@tanstack/react-start";
import { getBearerToken } from "./client";
import { assertSameSiteRequest } from "./isolation.server";
import { requireUserId } from "./verify.server";

export const authMiddleware = createMiddleware().server(
  async ({ next, data }) => {
    assertSameSiteRequest();
    const bearer =
      typeof data === "object" && data !== null && "bearer" in data
        ? (data as { bearer?: unknown }).bearer
        : undefined;
    const bearerToken = typeof bearer === "string" ? bearer : undefined;
    const userId = await requireUserId(bearerToken);
    return next({ context: { userId } });
  },
);

export function withAuthBearer<T extends Record<string, unknown>>(
  payload: T,
): T & { bearer?: string } {
  const token = getBearerToken();
  return token ? { ...payload, bearer: token } : payload;
}
