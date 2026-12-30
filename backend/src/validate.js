const { ApiError } = require("./errors");

/** Parses with a zod schema, or throws 422 with one message per field. */
function parse(schema, input) {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;
  const details = result.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
  throw new ApiError(422, "VALIDATION_ERROR", details[0].message, details);
}

module.exports = { parse };
