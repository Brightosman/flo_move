"use server";
import { manageAdmin, currentAdmin, closeSession } from "./auth";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
export async function saveAdmin(form: FormData) {
  const error = await manageAdmin(form);
  if (error) return error;
  revalidatePath("/admin");
  if (!(await currentAdmin())) {
    await closeSession();
    redirect("/admin");
  }
  return "";
}
