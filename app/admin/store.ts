import "server-only";
import { createClient, type Client, type Row } from "@libsql/client";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import type { Job, RequestDetails, Stage } from "./model";

export const persistent = process.env.FLO_USE_DATABASE === "true";
let database: Promise<Client> | undefined;
async function connect() {
  let url = process.env.TURSO_DATABASE_URL;
  if (!url) {
    if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME)
      throw new Error("Configure persistent admin storage");
    const dir =
      process.env.FLO_DATA_DIR ||
      (process.env.LOCALAPPDATA
        ? path.join(process.env.LOCALAPPDATA, "FloRemoval", "data")
        : path.join(process.cwd(), ".flo-data"));
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    url = "file:" + path.join(dir, "admin.db").replaceAll("\\", "/");
  }
  const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  await client.execute(
    "CREATE TABLE IF NOT EXISTS flo_sessions(token TEXT PRIMARY KEY, login TEXT NOT NULL, expires INTEGER NOT NULL)",
  );
  await client.execute(`CREATE TABLE IF NOT EXISTS flo_jobs (
    id TEXT PRIMARY KEY, received TEXT NOT NULL, details TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'New', memo TEXT NOT NULL DEFAULT '',
    scheduled TEXT NOT NULL, price INTEGER, expense INTEGER,
    version INTEGER NOT NULL DEFAULT 0, notification TEXT NOT NULL DEFAULT 'Pending'
  )`);
  await client.execute(
    "CREATE TABLE IF NOT EXISTS flo_accounts (login TEXT PRIMARY KEY, salt TEXT NOT NULL, digest TEXT NOT NULL)",
  );
  for (const event of ["UPDATE", "DELETE"]) {
    await client.execute(
      "CREATE TRIGGER IF NOT EXISTS revoke_" +
        event +
        " AFTER " +
        event +
        " ON flo_accounts BEGIN DELETE FROM flo_sessions WHERE login=OLD.login; END",
    );
  }
  await client.execute(
    "CREATE TABLE IF NOT EXISTS flo_settings (id INTEGER PRIMARY KEY, version INTEGER NOT NULL, data TEXT NOT NULL)",
  );
  await client.execute(
    "CREATE TABLE IF NOT EXISTS flo_estimates (id TEXT PRIMARY KEY, revision INTEGER NOT NULL, updated INTEGER NOT NULL, details TEXT NOT NULL)",
  );
  await client.execute(
    "CREATE INDEX IF NOT EXISTS estimates_updated ON flo_estimates(updated DESC)",
  );
  await client.execute(
    "CREATE TABLE IF NOT EXISTS flo_estimate_cleanup (id INTEGER PRIMARY KEY, day INTEGER NOT NULL)",
  );
  await client.execute(
    "CREATE TRIGGER IF NOT EXISTS expire_estimates AFTER INSERT ON flo_estimate_cleanup BEGIN DELETE FROM flo_estimates WHERE updated < NEW.day * 86400000 - 90 * 86400000; END",
  );
  await client.execute(
    "CREATE TABLE IF NOT EXISTS flo_templates (id TEXT PRIMARY KEY, name TEXT UNIQUE COLLATE NOCASE NOT NULL, subject TEXT NOT NULL, body TEXT NOT NULL, version INTEGER DEFAULT 1 NOT NULL)",
  );
  await client.execute(
    "CREATE TABLE IF NOT EXISTS flo_email_settings (id INTEGER PRIMARY KEY, reply_to TEXT NOT NULL)",
  );
  return client;
}
export function db() {
  if (!persistent) throw Error("Database disabled");
  return (database ??= connect().catch((error) => {
    database = undefined;
    throw error;
  }));
}

export async function saveRequest(details: RequestDetails) {
  const id = randomUUID();
  await (
    await db()
  ).execute({
    sql: "INSERT INTO flo_jobs (id,received,details,scheduled) VALUES (?,?,?,?)",
    args: [id, new Date().toISOString(), JSON.stringify(details), details.date],
  });
  return id;
}
export async function notification(id: string, status: "Sent" | "Failed") {
  await (
    await db()
  ).execute({
    sql: "UPDATE flo_jobs SET notification=? WHERE id=?",
    args: [status, id],
  });
}
function mapJob(row: Row): Job {
  return {
    ...JSON.parse(String(row.details)),
    id: row.id,
    received: row.received,
    status: row.status,
    scheduled: row.scheduled,
    memo: row.memo,
    version: row.version,
    notification: row.notification,
    price: row.price === null ? null : Number(row.price) / 100,
    expense: row.expense === null ? null : Number(row.expense) / 100,
  };
}
export async function listJobs() {
  const result = await (
    await db()
  ).execute("SELECT * FROM flo_jobs ORDER BY received DESC");
  return result.rows.map(mapJob);
}
export async function updateJob(
  id: string,
  version: number,
  status: Stage,
  memo: string,
  scheduled: string,
  price: number | null,
  expense: number | null,
) {
  const result = await (
    await db()
  ).execute({
    sql: "UPDATE flo_jobs SET status=?,memo=?,scheduled=?,price=?,expense=?,version=version+1 WHERE id=? AND version=?",
    args: [status, memo, scheduled, price, expense, id, version],
  });
  return result.rowsAffected === 1;
}

export async function readReplyTo() {
  if (!persistent) return process.env.FLO_REPLY_TO?.trim() || "";
  const { rows } = await (
    await db()
  ).execute("SELECT reply_to FROM flo_email_settings WHERE id=1");
  return String(rows[0]?.reply_to ?? process.env.FLO_REPLY_TO ?? "").trim();
}
