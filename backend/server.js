// Local entry point. On Vercel, api/index.js is used instead.
const app = require("./src/app");
const { jwtSecret, port } = require("./src/config");
const logger = require("./src/logger");

if (jwtSecret) app.listen(port, () => logger.info(`Booking API running on http://localhost:${port}`));
