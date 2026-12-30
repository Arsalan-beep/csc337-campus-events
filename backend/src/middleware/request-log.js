const { randomUUID } = require("node:crypto");
const logger = require("../logger");

const VALID_ID = /^[\w.-]{1,128}$/; // no spaces or newlines, so an ID cannot forge log lines

/** Gives each request a logger that carries its correlation ID, and logs the result. */
module.exports = function requestLog(req, res, next) {
  const incoming = req.get("x-correlation-id");
  const correlationId = VALID_ID.test(incoming ?? "") ? incoming : randomUUID();
  const startedAt = performance.now();

  req.log = logger.child({ correlationId });
  res.set("x-correlation-id", correlationId);
  res.on("finish", () => {
    req.log.info(
      {
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs: Math.round(performance.now() - startedAt),
      },
      "api request completed",
    );
  });
  next();
};
