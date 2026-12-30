import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { CORRELATION_HEADER, resolveCorrelationId } from "@/lib/correlation";
import { logger } from "@/lib/logger";

/**
 * Runs before every page and Route Handler:
 * 1. gives the request a correlation ID (request header, response header, log line)
 * 2. protects /dashboard (any logged-in user) and /staff (staff role only)
 */
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const correlationId = resolveCorrelationId(req.headers.get(CORRELATION_HEADER));
  const log = logger.child({ correlationId, method: req.method, path: pathname });
  log.info("request received");

  const respond = (res: NextResponse) => {
    res.headers.set(CORRELATION_HEADER, correlationId);
    return res;
  };

  const isUnder = (base: string) => pathname === base || pathname.startsWith(`${base}/`);
  const staffOnly = isUnder("/staff");
  if (staffOnly || isUnder("/dashboard")) {
    const token = await getToken({ req });
    if (!token || token.accessTokenExpires <= Date.now()) {
      log.warn("not logged in, redirecting to /login");
      const login = new URL("/login", req.url);
      login.searchParams.set("callbackUrl", pathname + search);
      return respond(NextResponse.redirect(login));
    }
    if (staffOnly && token.role !== "staff") {
      log.warn({ role: token.role }, "staff page refused");
      return respond(NextResponse.redirect(new URL("/forbidden", req.url)));
    }
  }

  const headers = new Headers(req.headers);
  headers.set(CORRELATION_HEADER, correlationId);
  return respond(NextResponse.next({ request: { headers } }));
}

export const config = {
  runtime: "nodejs", // pino needs Node.js, not the Edge runtime
  matcher: "/((?!_next/|icon.svg|favicon.ico).*)",
};
