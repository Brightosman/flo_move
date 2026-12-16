import "server-only";
import {
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";

const username = process.env.FLO_ADMIN_USERNAME?.trim().toLowerCase() ?? "";
const password = process.env.FLO_ADMIN_PASSWORD ?? "";
export const ready =
  !!username &&
  username.length <= 128 &&
  password.trim().length >= 8 &&
  password.length <= 256;
const name = "flo_admin",
  lifetime = 8 * 3600;
const options = {
  path: "/admin",
  httpOnly: true,
  sameSite: "strict" as const,
  secure: process.env.NODE_ENV === "production",
};
const hash = (value: string) => createHash("sha256").update(value).digest();
let signingKey: Buffer | undefined;
function signature(payload: string) {
  signingKey ??= scryptSync(
    password,
    JSON.stringify([
      "flo-session-v1",
      username,
      process.env.FLO_ADMIN_KEY || "",
    ]),
    32,
  );
  return createHmac("sha256", signingKey).update(payload).digest("base64url");
}
export async function loginEnv(login: string, candidate: string) {
  if (!ready || login.length > 128 || candidate.length > 256) return false;
  const validUser = timingSafeEqual(
    hash(login.trim().toLowerCase()),
    hash(username),
  );
  const validPassword = timingSafeEqual(hash(candidate), hash(password));
  if (!validUser || !validPassword) return false;
  const payload =
    String(Date.now() + lifetime * 1000) +
    "." +
    randomBytes(24).toString("base64url");
  (await cookies()).set(name, payload + "." + signature(payload), {
    ...options,
    maxAge: lifetime,
  });
  return true;
}
export async function envAdmin() {
  if (!ready) return null;
  const token = (await cookies()).get(name)?.value ?? "";
  const match = /^(\d{13}\.[\w-]{32})\.([\w-]{43})$/.exec(token);
  if (!match || Number(match[1].slice(0, 13)) <= Date.now()) return null;
  return timingSafeEqual(hash(signature(match[1])), hash(match[2]))
    ? username
    : null;
}
export async function logoutEnv() {
  (await cookies()).set(name, "", { ...options, maxAge: 0 });
}
