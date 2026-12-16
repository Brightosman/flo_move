"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { openSession, signedIn, closeSession, changePassword } from "./auth";
import { stages, type Stage } from "./model";
import { persistent, updateJob } from "./store";

export async function login(form: FormData) {
  const ok = await openSession(
    String(form.get("username") ?? "").trim(),
    String(form.get("password") ?? ""),
  );
  redirect(ok ? "/admin" : "/admin?error=login");
}
export async function logout() {
  await closeSession();
  redirect("/admin");
}
export async function saveJob(form: FormData) {
  if (!(await signedIn())) redirect("/admin");
  if (!persistent) redirect("/admin");
  const field = (key: string) => String(form.get(key) ?? "").trim();
  const amount = (key: string) =>
    field(key) === "" ? null : Math.round(Number(field(key)) * 100);
  const id = field("id"),
    version = Number(field("version")),
    status = field("status") as Stage;
  const memo = field("memo"),
    scheduled = field("scheduled"),
    price = amount("price"),
    expense = amount("expense");
  const detail = "/admin?job=" + encodeURIComponent(id);
  if (
    !stages.includes(status) ||
    !Number.isInteger(version) ||
    memo.length > 5000 ||
    [price, expense].some(
      (n) => n !== null && (!Number.isSafeInteger(n) || n < 0 || n > 100000000),
    ) ||
    (status === "Booked" && !scheduled) ||
    (scheduled &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(scheduled) ||
        !Number.isFinite(Date.parse(scheduled))))
  )
    redirect(detail + "&error=invalid");
  const saved = await updateJob(
    id,
    version,
    status,
    memo,
    scheduled,
    price,
    expense,
  );
  revalidatePath("/admin");
  redirect(detail + (saved ? "&saved=1" : "&error=conflict"));
}

import { readRules, storeRules } from "./rules";
import { fieldsFor } from "./fields";

export async function saveRules(form: FormData) {
  if (!(await signedIn())) redirect("/admin");
  const tab = String(form.get("tab"));
  if (!["pricing", "margins", "volumes", "costs"].includes(tab))
    redirect("/admin");
  const url = "/admin?tab=" + tab;
  const rules = await readRules();
  if (String(rules.version) !== form.get("version"))
    redirect(url + "&error=stale");
  function read(name: string, min: number, max: number, places = 2) {
    const raw = form.get(name);
    const value = Number(raw);
    if (
      typeof raw !== "string" ||
      !raw.trim() ||
      !Number.isFinite(value) ||
      value < min ||
      value > max ||
      Number(value.toFixed(places)) !== value
    )
      redirect(url + "&error=value");
    return value;
  }
  if (tab === "volumes") {
    for (const id of Object.keys(rules.catalogue)) {
      const entry = rules.catalogue[id];
      for (const label of Object.keys(entry.volumes))
        entry.volumes[label] = read(id + "." + label, 0.0001, 200, 4);
      entry.handling = read(id + ".handling", 0, 100000);
    }
  } else {
    const group = rules[tab as "pricing" | "margins" | "costs"];
    for (const field of fieldsFor(tab, rules)) {
      const key = field.name.split(".")[1];
      Object.assign(group, {
        [key]: read(field.name, field.min, field.max) / field.scale,
      });
    }
  }
  const saved = await storeRules(rules);
  revalidatePath("/admin");
  redirect(url + (saved ? "&saved=1" : "&error=stale"));
}

export async function resetPassword(form: FormData) {
  if (!(await signedIn())) redirect("/admin");
  const next = String(form.get("next") ?? "");
  if (
    next !== form.get("confirm") ||
    !(await changePassword(String(form.get("current") ?? ""), next))
  )
    redirect("/admin?tab=account&error=password");
  await closeSession();
  redirect("/admin?updated=1");
}
