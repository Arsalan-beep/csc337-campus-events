require("dotenv").config({ quiet: true });

module.exports = {
  port: Number(process.env.PORT) || 4000,
  // Read lazily, so importing the app never crashes on its own.
  get jwtSecret() {
    if (!process.env.JWT_SECRET) throw new Error("Missing environment variable JWT_SECRET. See backend/.env.example");
    return process.env.JWT_SECRET;
  },
  jwtExpiresIn: "2h",
};
