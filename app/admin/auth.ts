import "server-only";
import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
  scrypt,
} from "node:crypto";
import { cookies } from "next/headers";
import { ready, envAdmin, loginEnv, logoutEnv } from "./envAuth";
import { db, persistent } from "./store";

const cookie = "flo_admin";
const lifetime = 8 * 60 * 60;
const key = process.env.FLO_ADMIN_KEY ?? "";
export const configured = persistent ? key.length >= 32 : ready;
export const username = "admin@admin.com";
const originalLogin = "admin@admin";
const hash = (value: string) => createHash("sha256").update(value).digest();
function passwordHash(password: string, salt: string) {
  return new Promise<string>((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (error, result) =>
        error ? reject(error) : resolve(result.toString("hex")),
    ),
  );
}
async function account(login: string) {
  const client = await db();
  const read = async () =>
    (
      await client.execute({
        sql: "SELECT salt,digest FROM flo_accounts WHERE login=?",
        args: [login],
      })
    ).rows[0];
  let row = await read();
  if (!row && login === username) {
    await client.execute({
      sql: "UPDATE OR IGNORE flo_accounts SET login=? WHERE login=?",
      args: [username, originalLogin],
    });
    row = await read();
  }
  if (!row && login === username) {
    const password = createHmac("sha256", key)
      .update("flo-initial-v2:" + originalLogin)
      .digest("base64url")
      .slice(0, 8);
    const salt = randomBytes(16).toString("hex");
    await client.execute({
      sql: "INSERT OR IGNORE INTO flo_accounts(login,salt,digest) SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM flo_accounts)",
      args: [username, salt, await passwordHash(password, salt)],
    });
    row = await read();
  }
  if (!row) return null;
  return { salt: String(row.salt), digest: String(row.digest) };
}
const tokenHash = (token: string) =>
  createHmac("sha256", key)
    .update("session:" + token)
    .digest("hex");
async function sessionToken() {
  return tokenHash((await cookies()).get(cookie)?.value ?? "");
}
export async function currentAdmin() {
  if (!persistent) return envAdmin();
  if (!configured || !(await cookies()).has(cookie)) return null;
  const { rows } = await (
    await db()
  ).execute({
    sql: "SELECT login FROM flo_sessions JOIN flo_accounts USING(login) WHERE token=? AND expires>?",
    args: [await sessionToken(), Date.now()],
  });
  return rows.length ? String(rows[0].login) : null;
}
export async function signedIn() {
  return Boolean(await currentAdmin());
}
async function verify(login: string, password: string) {
  if (!configured || !password || password.length > 256 || login.length > 254)
    return null;
  const row = await account(login);
  const candidate = await passwordHash(password, row?.salt ?? "missing");
  return row && timingSafeEqual(hash(candidate), hash(row.digest))
    ? row.digest
    : null;
}
const options = {
  path: "/admin",
  httpOnly: true,
  sameSite: "strict" as const,
  secure: process.env.NODE_ENV === "production",
};
export async function openSession(login: string, password: string) {
  if (!persistent) return loginEnv(login, password);
  login = login.trim().toLowerCase();
  const digest = await verify(login, password);
  if (!digest) return false;
  const token = randomBytes(32).toString("base64url");
  const client = await db();
  await client.execute({
    sql: "DELETE FROM flo_sessions WHERE expires<=?",
    args: [Date.now()],
  });
  const result = await client.execute({
    sql: "INSERT INTO flo_sessions SELECT ?,login,? FROM flo_accounts WHERE login=? AND digest=?",
    args: [tokenHash(token), Date.now() + lifetime * 1000, login, digest],
  });
  if (!result.rowsAffected) return false;
  (await cookies()).set(cookie, token, { ...options, maxAge: lifetime });
  return true;
}
export async function closeSession() {
  if (!persistent) return logoutEnv();
  if (configured)
    await (
      await db()
    ).execute({
      sql: "DELETE FROM flo_sessions WHERE token=?",
      args: [await sessionToken()],
    });
  (await cookies()).set(cookie, "", { ...options, maxAge: 0 });
}
async function credentials(password: string) {
  const salt = randomBytes(16).toString("hex");
  return [salt, await passwordHash(password, salt)];
}
export async function changePassword(current: string, next: string) {
  if (!persistent) return false;
  const login = await currentAdmin();
  if (!login || next.length < 8 || next.length > 256 || next === current)
    return false;
  const digest = await verify(login, current);
  if (!digest) return false;
  return (
    (
      await (
        await db()
      ).execute({
        sql: "UPDATE flo_accounts SET salt=?,digest=? WHERE login=? AND digest=?",
        args: [...(await credentials(next)), login, digest],
      })
    ).rowsAffected === 1
  );
}
export async function listAdmins() {
  const me = await currentAdmin();
  if (!me) throw Error("Sign in required");
  const { rows } = await (
    await db()
  ).execute("SELECT login FROM flo_accounts ORDER BY login");
  return { me, users: rows.map((r) => String(r.login)) };
}
export async function manageAdmin(form: FormData) {
  if (!persistent) return "Managed in environment settings.";
  const get = (name: string) => String(form.get(name) ?? "");
  const actor = await currentAdmin();
  if (!actor) return "Sign in again.";
  const op = get("op"),
    target = get("target"),
    login = get("login").trim().toLowerCase(),
    password = get("password");
  if (!["add", "edit", "delete"].includes(op)) return "Invalid action.";
  if (op === "delete" && target === actor)
    return "You cannot delete your own account.";
  if (op !== "delete") {
    if (login.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(login))
      return "Enter a valid email address.";
    if (op === "add" || password) {
      if (password.length < 8 || password.length > 256)
        return "Use 8 to 256 characters.";
    }
    if (password !== get("confirm")) return "Passwords do not match.";
    if (op === "edit" && target === login && !password)
      return "Enter a different email or password.";
  }
  if (!(await verify(actor, get("current"))))
    return "Check your current password.";
  const client = await db();
  const values = op !== "delete" && password ? await credentials(password) : [];
  const guard =
    " EXISTS(SELECT 1 FROM flo_sessions WHERE login=? AND token=? AND expires>?)";
  const args = [actor, await sessionToken(), Date.now()];
  const result = await client.execute(
    op === "add"
      ? {
          sql:
            "INSERT OR IGNORE INTO flo_accounts(login,salt,digest) SELECT ?,?,? WHERE" +
            guard,
          args: [login, ...values, ...args],
        }
      : op === "delete"
        ? {
            sql:
              "DELETE FROM flo_accounts WHERE login=? AND (SELECT COUNT(*) FROM flo_accounts)>1 AND" +
              guard,
            args: [target, ...args],
          }
        : {
            sql:
              "UPDATE OR IGNORE flo_accounts SET login=?" +
              (password ? ",salt=?,digest=?" : "") +
              " WHERE login=? AND" +
              guard,
            args: [login, ...values, target, ...args],
          },
  );
  return result.rowsAffected
    ? ""
    : "Email already in use or account unavailable. Refresh and try again.";
}
