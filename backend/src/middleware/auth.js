const jwt = require("jsonwebtoken");
const config = require("../config");
const { ApiError } = require("../errors");
const { findUser } = require("../users");

function authenticate(req, res, next) {
  const [scheme, token] = (req.get("authorization") ?? "").split(" ");
  if (scheme !== "Bearer" || !token) throw new ApiError(401, "UNAUTHORIZED", "Please log in first");

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"] });
  } catch {
    throw new ApiError(401, "UNAUTHORIZED", "Your session has expired. Please log in again");
  }
  // The role comes from the user list, not the token, so a role change applies at once.
  req.user = findUser(payload.sub);
  if (!req.user) throw new ApiError(401, "UNAUTHORIZED", "This account no longer exists");
  next();
}

/** requireRole("staff") = logged in AND staff. */
const requireRole = (role) => [
  authenticate,
  (req, res, next) => {
    if (req.user.role !== role) throw new ApiError(403, "FORBIDDEN", `Only ${role} accounts can do this`);
    next();
  },
];

module.exports = { requireRole };
