const mongoose = require("mongoose");
const { ApiError } = require("./errors");

/** Parses with a zod schema, or throws 422 with one message per field. */
function parse(schema, input) {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;
  const details = result.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
  throw new ApiError(422, "VALIDATION_ERROR", details[0].message, details);
}

/** A malformed ID can never exist, so it is a 404 like any other unknown ID. */
function assertId(id, label) {
  if (!mongoose.isObjectIdOrHexString(id)) throw new ApiError(404, "NOT_FOUND", `${label} not found`);
}

module.exports = { parse, assertId };
