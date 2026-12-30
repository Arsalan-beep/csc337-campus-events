import type { DefaultSession } from "next-auth";
import type { Role } from "@/lib/types";

declare module "next-auth" {
  interface User {
    username: string;
    role: Role;
    accessToken: string;
  }
  interface Session {
    user: DefaultSession["user"] & { username: string; role: Role };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    username: string;
    role: Role;
    accessToken: string;
    accessTokenExpires: number;
  }
}
