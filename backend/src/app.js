const express = require("express");
const helmet = require("helmet");
const { BlobError } = require("@vercel/blob");
const { ApiError } = require("./errors");
const requestLog = require("./middleware/request-log");

const app = express();
app.use(helmet());
app.use(requestLog);
app.use(express.json({ limit: "20kb" }));

app.get("/", (req, res) => res.json({ service: "CUI Campus Event Booking API", docs: "docs/API_CONTRACT.md" }));
app.use("/api/v1/auth", require("./routes/auth"));
app.use("/api/v1/resources", require("./routes/resources"));
app.use("/api/v1/bookings", require("./routes/bookings"));

app.use(() => {
  throw new ApiError(404, "NOT_FOUND", "Route not found");
});

// Express recognises an error handler by its four parameters.
app.use((err, req, res, _next) => {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: err.code, message: err.message, details: err.details });
  }
  if (err.type === "entity.parse.failed" || err.type === "entity.too.large") {
    return res.status(err.status).json({ error: "BAD_REQUEST", message: "The request body is not valid JSON" });
  }
  req.log.error({ err }, "unhandled error");
  if (err instanceof BlobError) {
    return res.status(503).json({ error: "SERVICE_UNAVAILABLE", message: "The booking service is temporarily unavailable" });
  }
  res.status(500).json({ error: "INTERNAL_ERROR", message: "Something went wrong on our side" });
});

module.exports = app;
