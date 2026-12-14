import { randomBytes, createHmac } from "node:crypto";
import { readFileSync, appendFileSync } from "node:fs";

const path = ".env.local";
let source = "";
try {
  source = readFileSync(path, "utf8");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
let key = source.match(/^FLO_ADMIN_KEY=([a-zA-Z0-9_-]{32,})\s*$/m)?.[1];
if (!key) {
  if (/^\s*FLO_ADMIN_KEY\s*=/m.test(source)) throw new Error("Check the existing FLO_ADMIN_KEY in .env.local");
  key = randomBytes(32).toString("base64url");
  appendFileSync(path, "\nFLO_ADMIN_KEY=" + key + "\n", {mode:0o600});
  console.log("Created a local admin key. Restart Next.js if it is running.");
}
if (!process.argv.includes("--init")) {
  const password = createHmac("sha256", key).update("flo-initial-v2:admin@admin").digest("base64url").slice(0, 8);
  console.log("Username: admin@admin.com\nInitial password: " + password + "\nOnly valid until changed in the dashboard.");
}
