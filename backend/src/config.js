require("dotenv").config({ quiet: true });

const isProduction = process.env.NODE_ENV === "production";

function requireEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. See backend/.env.example`);
  return value;
}

module.exports = {
  isProduction,
  port: Number(process.env.PORT) || 4000,
  // Read lazily so that importing the app (e.g. in tests) never crashes on its own.
  get jwtSecret() {
    return requireEnv("JWT_SECRET");
  },
  jwtExpiresIn: "2h",
};
