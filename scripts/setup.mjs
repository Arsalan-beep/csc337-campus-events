// npm run setup: installs the API's packages and creates both env files with random secrets.
import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

function createEnv(example, target, secretName) {
  if (existsSync(target)) return console.log(`${target} already exists, left unchanged`);
  const secret = randomBytes(32).toString("hex");
  const text = readFileSync(example, "utf8").replace(new RegExp(`^${secretName}=\\r?$`, "m"), `${secretName}=${secret}`);
  writeFileSync(target, text);
  console.log(`${target} created`);
}

execSync("npm install --prefix backend", { stdio: "inherit" });
createEnv(".env.example", ".env.local", "NEXTAUTH_SECRET");
createEnv("backend/.env.example", "backend/.env", "JWT_SECRET");
console.log("\nReady. Start everything with: npm run dev:all");
