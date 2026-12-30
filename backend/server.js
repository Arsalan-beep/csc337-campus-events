// Local / Docker entry point. On Vercel, api/index.js is used instead.
const app = require("./src/app");
const { port, jwtSecret } = require("./src/config");
const { connect, disconnect } = require("./src/db");
const logger = require("./src/logger");

async function start() {
  if (!jwtSecret) return;
  await connect();
  const server = app.listen(port, () => logger.info(`Booking API running on http://localhost:${port}`));
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, () => server.close(() => disconnect().finally(() => process.exit(0))));
  }
}

start().catch((err) => {
  logger.fatal({ err }, "startup failed");
  process.exit(1);
});
