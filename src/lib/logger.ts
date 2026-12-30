import pino from "pino";

/** JSON logs on stdout: readable by `vercel logs`, grep or any log service. */
export const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  base: { service: "web" },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: ["password", "accessToken", "authorization"],
});
