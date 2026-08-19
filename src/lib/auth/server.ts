import { betterAuth } from "better-auth";
import { bearer, genericOAuth } from "better-auth/plugins";
import { dbSource, getPglite } from "@/lib/db";
import { emailAndPasswordEnabled } from "./email-password";
import { pgliteDialect } from "./pglite-dialect";
import {
  GROK_ISSUER_DEFAULT,
  PREVIEW_ALLOWED_HOSTS,
  PREVIEW_CLIENT_ID,
  PREVIEW_CLIENT_SECRET,
} from "./preview";
import { GROK_PROVIDERS } from "./providers";

export const authConfigured = import.meta.env.VITE_AUTH_ENABLED !== "false";

const issuer = (
  process.env.GROK_AUTH_ISSUER?.trim() || GROK_ISSUER_DEFAULT
).replace(/\/+$/, "");

const clientId = process.env.GROK_AUTH_CLIENT_ID?.trim() || PREVIEW_CLIENT_ID;
const clientSecret =
  process.env.GROK_AUTH_CLIENT_SECRET?.trim() || PREVIEW_CLIENT_SECRET;

const genericOAuthProviders = GROK_PROVIDERS.map((p) => ({
  providerId: p.providerId,
  clientId,
  clientSecret,
  discoveryUrl: `${issuer}/oidc/${p.idp}/.well-known/openid-configuration`,
  authorizationUrl: `${issuer}/oidc/${p.idp}/auth`,
  tokenUrl: `${issuer}/oidc/${p.idp}/token`,
  userInfoUrl: `${issuer}/oidc/${p.idp}/userinfo`,
  accountIssuer: issuer,
  scopes: ["openid", "profile", "email"],
  pkce: true,
}));

export const SESSION_TOKEN_COOKIE = "better-auth.session_token";

const sessionCookie = {
  name: SESSION_TOKEN_COOKIE,
  attributes: {
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
  },
};

const database =
  dbSource === "neon"
    ? {
        connectionString: process.env.DATABASE_URL!,
        type: "postgres" as const,
      }
    : {
        dialect: pgliteDialect(() => getPglite()),
        type: "postgres" as const,
      };

export const auth = betterAuth({
  secret:
    process.env.BETTER_AUTH_SECRET?.trim() ||
    process.env.SESSION_SECRET?.trim() ||
    "grok-build-preview-session-secret-must-be-at-least-32-chars",
  database,
  advanced: {
    cookiePrefix: "grok",
    useSecureCookies: process.env.NODE_ENV === "production",
    crossSubDomainCookies: { enabled: false },
    defaultCookieAttributes: sessionCookie.attributes,
  },
  trustedOrigins: [
    ...PREVIEW_ALLOWED_HOSTS,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8080",
    "http://127.0.0.1:8080",
  ],
  ...(emailAndPasswordEnabled ? { emailAndPassword: { enabled: true } } : {}),
  plugins: [genericOAuth({ config: genericOAuthProviders }), bearer()],
});
