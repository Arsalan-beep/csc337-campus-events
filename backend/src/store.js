const { BlobNotFoundError, BlobPreconditionFailedError, get, head, put } = require("@vercel/blob");
const { setTimeout: sleep } = require("node:timers/promises");
const { ApiError } = require("./errors");
const { createSeed } = require("./seed-data");

/*
 * All data is one JSON document: { events, bookings }.
 *
 * A change is: load the document with its version, edit it, save it ONLY IF the stored version
 * is still the same. If somebody else saved in between, the save is refused and the change
 * starts again with the new data. So two students can never both get the last seat, and a
 * booking and its seats are always saved together.
 */
const MAX_ATTEMPTS = 20;

class VersionConflict extends Error {}

function createStore(driver) {
  let queue = Promise.resolve();

  async function load(options) {
    const current = await driver.load(options);
    if (current) return current;
    // First use. If another instance creates the document first, ours is refused: use theirs.
    await driver.save(createSeed(), null).catch((err) => {
      if (!(err instanceof VersionConflict)) throw err;
    });
    return driver.load(options);
  }

  async function tryUpdate(change) {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const { data, version } = await load({ forUpdate: true });
      const result = change(data); // throws an ApiError to refuse: then nothing is saved
      try {
        await driver.save(data, version);
        return result;
      } catch (err) {
        if (!(err instanceof VersionConflict)) throw err;
        await sleep(Math.random() * 50 * attempt);
      }
    }
    throw new ApiError(503, "BUSY", "Many people are booking right now. Please try again");
  }

  return {
    read: async () => (await load()).data,
    /** Runs `change(data)` and saves the result. Changes of one server wait for each other. */
    update(change) {
      const result = queue.then(() => tryUpdate(change));
      queue = result.catch(() => {});
      return result;
    },
  };
}

/** Local runs and tests. The data is gone when the process stops. */
function memoryDriver() {
  let json = null;
  let version = 0;
  return {
    load: async () => json && { data: JSON.parse(json), version },
    save: async (data, expected) => {
      if (expected !== (json ? version : null)) throw new VersionConflict();
      json = JSON.stringify(data);
      version += 1;
    },
  };
}

/** Production: a private file in Vercel Blob. Its ETag is the version, needed only for updates. */
function blobDriver(pathname = "data.json") {
  return {
    async load({ forUpdate = false } = {}) {
      try {
        // The version comes first. If somebody saves between the two reads, ours is too old and
        // the save is refused. In the other order, their change could be overwritten.
        const version = forUpdate ? (await head(pathname)).etag : undefined;
        const file = await get(pathname, { access: "private", useCache: false });
        return file && { data: await new Response(file.stream).json(), version };
      } catch (err) {
        if (err instanceof BlobNotFoundError) return null;
        throw err;
      }
    },
    async save(data, expected) {
      try {
        await put(pathname, JSON.stringify(data), {
          access: "private",
          contentType: "application/json",
          ...(expected ? { ifMatch: expected, allowOverwrite: true } : { allowOverwrite: false }),
        });
      } catch (err) {
        const alreadyCreated = !expected && /already exists/i.test(err.message);
        if (err instanceof BlobPreconditionFailedError || alreadyCreated) throw new VersionConflict();
        throw err;
      }
    },
  };
}

function chooseDriver() {
  if (process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN) return blobDriver();
  if (process.env.VERCEL) throw new Error("Connect a Vercel Blob store to this project");
  return memoryDriver();
}

let store;
/** The store of this server, created on first use. */
const getStore = () => (store ??= createStore(chooseDriver()));

module.exports = { createStore, getStore, memoryDriver };
