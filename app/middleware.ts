import { NextRequest, NextResponse } from "next/server";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const ALLOWED_ORIGINS = [
  "https://play.aerodart.de",
  "https://aerodart.de",
  "https://www.aerodart.de",
];

const RATE_LIMITED_PATHS = [
  "/api/auth/signin",
  "/api/auth/login",
  "/api/auth/register",
  "/api/login",
  "/api/register",
  "/login",
];

// Rate Limiter nur initialisieren, wenn Env-Variablen gesetzt sind
const ratelimit =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Ratelimit({
        redis: Redis.fromEnv(),
        limiter: Ratelimit.slidingWindow(5, "60 s"), // Max. 5 Anfragen pro 60 Sek.
        analytics: true,
      })
    : null;

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Rate Limiting für alle Auth-/Login-Endpunkte (Issues 7-12)
  if (ratelimit && RATE_LIMITED_PATHS.some((path) => pathname.startsWith(path))) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "127.0.0.1";
    const { success, remaining } = await ratelimit.limit(ip);

    if (!success) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        {
          status: 429,
          headers: {
            "X-RateLimit-Remaining": String(remaining),
            "Retry-After": "60",
          },
        }
      );
    }
  }

  // 2. Strikte CORS-Validierung statt Wildcard '*' (Issue 4)
  const origin = request.headers.get("origin") ?? "";
  const response = NextResponse.next();

  if (ALLOWED_ORIGINS.includes(origin)) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }

  return response;
}

export const config = {
  matcher: [
    "/api/:path*",
    "/login",
  ],
};
