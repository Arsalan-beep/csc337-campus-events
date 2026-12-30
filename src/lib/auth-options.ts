import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { api, ApiError } from "./api";
import { resolveCorrelationId } from "./correlation";
import type { Role } from "./types";

const SESSION_SECONDS = 2 * 60 * 60; // same lifetime as the API's access token

interface LoginResponse {
  accessToken: string;
  user: { id: string; username: string; name: string; role: Role };
}

/** Reads `exp` from the API token, so our session never outlives it. */
function expiryOf(accessToken: string): number {
  try {
    const payload = JSON.parse(Buffer.from(accessToken.split(".")[1], "base64url").toString());
    if (typeof payload.exp === "number") return payload.exp * 1000;
  } catch {
    // not a JWT: fall through to our own limit
  }
  return Date.now() + SESSION_SECONDS * 1000;
}

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: SESSION_SECONDS },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Campus account",
      credentials: { username: { label: "Username" }, password: { label: "Password", type: "password" } },
      async authorize(credentials, req) {
        try {
          const { accessToken, user } = await api<LoginResponse>("/auth/login", {
            method: "POST",
            body: { username: credentials?.username, password: credentials?.password },
            correlationId: resolveCorrelationId(req.headers?.["x-correlation-id"]),
          });
          return { ...user, accessToken };
        } catch (err) {
          // null = "wrong username or password". Anything else (API down) must say so.
          if (err instanceof ApiError && [401, 422].includes(err.status)) return null;
          throw new Error("SERVICE_UNAVAILABLE");
        }
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.username = user.username;
        token.role = user.role;
        token.accessToken = user.accessToken;
        token.accessTokenExpires = expiryOf(user.accessToken);
      }
      return token;
    },
    // This is what the browser can read. The access token is left out on purpose.
    session({ session, token }) {
      session.user = { name: token.name, username: token.username, role: token.role };
      session.expires = new Date(token.accessTokenExpires).toISOString();
      return session;
    },
  },
};
