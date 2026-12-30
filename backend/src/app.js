const express = require("express");
const helmet = require("helmet");
const { connect } = require("./db");
const { ApiError } = require("./errors");
const requestLog = require("./middleware/request-log");

const app = express();
app.set("trust proxy", 1);
app.use(helmet());
app.use(requestLog);
app.use(express.json({ limit: "20kb" }));

app.get("/", (req, res) => res.json({ service: "CUI Campus Event Booking API", docs: "docs/API_CONTRACT.md" }));

app.use("/api/v1", async (req, res, next) => {
  try {
    await connect();
  } catch (err) {
    req.log.error({ err }, "database unavailable");
    throw new ApiError(503, "SERVICE_UNAVAILABLE", "The booking service is temporarily unavailable");
  }
  next();
});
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
  res.status(500).json({ error: "INTERNAL_ERROR", message: "Something went wrong on our side" });
});

module.exports = app;
