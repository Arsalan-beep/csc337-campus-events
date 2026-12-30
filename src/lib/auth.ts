import "server-only";
import { cookies, headers } from "next/headers";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { ApiError } from "./api";
import type { Role } from "./types";

export interface Auth {
  username: string;
  role: Role;
  accessToken: string;
}

/** Who is logged in, read from the encrypted cookie. For Server Components and Route Handlers. */
export async function getAuth(): Promise<Auth | null> {
  const cookieStore = await cookies();
  const req = {
    headers: Object.fromEntries(await headers()),
    cookies: Object.fromEntries(cookieStore.getAll().map((c) => [c.name, c.value])),
  } as unknown as NextRequest; // getToken only uses these two fields
  const token = await getToken({ req });
  if (!token || token.accessTokenExpires <= Date.now()) return null;
  return { username: token.username, role: token.role, accessToken: token.accessToken };
}

/** For Route Handlers: throws 401 / 403 unless the user has this role. */
export async function requireRole(role: Role): Promise<Auth> {
  const auth = await getAuth();
  if (!auth) throw new ApiError(401, "Please log in first", "UNAUTHORIZED");
  if (auth.role !== role) throw new ApiError(403, `Only ${role} accounts can do this`, "FORBIDDEN");
  return auth;
}
