const mongoose = require("mongoose");
const { isProduction } = require("./config");
const logger = require("./logger");
const { seedIfEmpty } = require("./seed-data");

let connecting = null; // shared promise: one connection per process / serverless instance
let memoryServer = null;

/**
 * MONGODB_URI is the name used by Vercel's MongoDB Atlas integration.
 * With neither variable (and only outside production) a throw-away MongoDB is started,
 * so the project runs and can be tested without installing a database.
 */
async function resolveUri() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (uri) return uri;
  if (isProduction) throw new Error("Missing environment variable MONGO_URI or MONGODB_URI");
  const { MongoMemoryServer } = require("mongodb-memory-server-core");
  logger.info("MONGO_URI is not set: starting a temporary in-memory MongoDB (first run downloads it)");
  memoryServer = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } });
  return memoryServer.getUri();
}

function connect() {
  connecting ??= (async () => {
    await mongoose.connect(await resolveUri(), {
      dbName: "campus_booking",
      serverSelectionTimeoutMS: 8000,
    });
    await seedIfEmpty();
    logger.info("MongoDB connected");
  })().catch((err) => {
    connecting = null; // let the next request try again
    throw err;
  });
  return connecting;
}

async function disconnect() {
  await mongoose.disconnect();
  await memoryServer?.stop();
  connecting = memoryServer = null;
}

module.exports = { connect, disconnect };
