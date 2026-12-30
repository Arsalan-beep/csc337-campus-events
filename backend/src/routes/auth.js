const { Router } = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { z } = require("zod");
const config = require("../config");
const User = require("../models/User");
const { ApiError } = require("../errors");
const { parse } = require("../validate");

const router = Router();
const credentials = z.object({
  username: z.string("Username is required").trim().min(1, "Username is required"),
  password: z.string("Password is required").min(1, "Password is required"),
});

router.post("/login", async (req, res) => {
  const { username, password } = parse(credentials, req.body);
  const user = await User.findOne({ username: username.toLowerCase() }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    req.log.warn({ username }, "login failed");
    throw new ApiError(401, "INVALID_CREDENTIALS", "Wrong username or password");
  }
  const accessToken = jwt.sign({ role: user.role }, config.jwtSecret, {
    subject: user.id,
    expiresIn: config.jwtExpiresIn,
    algorithm: "HS256",
  });
  res.json({ accessToken, user: { id: user.id, username: user.username, name: user.name, role: user.role } });
});

module.exports = router;
