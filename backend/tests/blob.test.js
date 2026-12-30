const { test } = require("node:test");
const { expect } = require("expect");
const blob = require("@vercel/blob");

/** A fake Blob service. As in the real one, only head() returns the ETag that put() accepts. */
const service = { body: null, version: 0 };
require.cache[require.resolve("@vercel/blob")].exports = {
  ...blob,
  head: async () => {
    if (service.body === null) throw new blob.BlobNotFoundError();
    return { etag: `"v${service.version}"` };
  },
  get: async () =>
    service.body === null
      ? null
      : { stream: new Response(service.body).body, blob: { etag: `W/"v${service.version}"` } },
  put: async (_path, body, { ifMatch, allowOverwrite }) => {
    if (ifMatch ? ifMatch !== `"v${service.version}"` : service.body !== null && !allowOverwrite)
      throw ifMatch ? new blob.BlobPreconditionFailedError() : new Error("This blob already exists");
    service.body = body;
    service.version += 1;
  },
};
process.env.BLOB_READ_WRITE_TOKEN = "test";
const { getStore } = require("../src/store");

test("Blob store: creates the sample events once, then keeps every parallel change", async () => {
  expect((await getStore().read()).events).toHaveLength(14);
  await Promise.all([1, 2, 3].map((id) => getStore().update((data) => void data.bookings.push({ id }))));
  expect((await getStore().read()).bookings.map((b) => b.id)).toEqual([1, 2, 3]);
  expect(service.version).toBe(4); // created once, changed three times
});
