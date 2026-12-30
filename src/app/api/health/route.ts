import { api } from "@/lib/api";
import { route } from "@/lib/route";

export const dynamic = "force-dynamic";

/** 200 when the booking API (and so its database) answers, 503 when it does not. */
export const GET = route(async (_req, { correlationId, log }) => {
  let apiStatus: "up" | "down" = "up";
  try {
    await api("/resources?page=1&limit=1", { correlationId, timeoutMs: 8000 });
  } catch {
    apiStatus = "down";
  }

  const healthy = apiStatus === "up";
  log[healthy ? "info" : "error"]({ dependencies: { api: apiStatus } }, "health checked");
  return Response.json(
    {
      status: healthy ? "healthy" : "unhealthy",
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      dependencies: { api: apiStatus },
    },
    { status: healthy ? 200 : 503, headers: { "cache-control": "no-store" } },
  );
});
