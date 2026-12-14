"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { signedIn } from "./auth";
import { readRules, storeRules } from "./rules";

const formats: Record<string, string[]> = {
  standard: ["Standard"],
  sizes: ["Small", "Medium", "Large"],
  assembly: ["Assembled", "Dismantled"],
};
const clean = (value: FormDataEntryValue | null) =>
  String(value ?? "")
    .trim()
    .replace(/\s+/g, " ");
const comparable = (s: string) => s.normalize("NFKC").toLowerCase();

export async function changeCatalogue(form: FormData) {
  if (!(await signedIn())) redirect("/admin");
  const rules = await readRules();
  const { catalogue, categories } = rules;
  if (String(rules.version) !== form.get("version"))
    return "Your catalogue has changed. Reload this page before editing.";
  const action = form.get("operation");
  const id = String(form.get("id") ?? "");
  const category = String(form.get("category") ?? "");
  const name = clean(form.get("name"));
  const existing = Object.hasOwn(catalogue, id) ? catalogue[id] : undefined;
  const isDelete = action === "deleteItem" || action === "deleteCategory";
  if (isDelete && form.get("confirm") !== "yes")
    return "Confirm the deletion to continue.";
  if (!isDelete && (!name || name.length > 80))
    return "Enter a name between 1 and 80 characters.";
  switch (action) {
    case "addCategory":
    case "editCategory": {
      if (action === "editCategory" && !categories.includes(id))
        return "Category no longer exists.";
      if (name.length > 48) return "Use 48 characters or fewer for a category.";
      if (
        ["all items", "all rooms", "all categories"].includes(comparable(name))
      )
        return "Choose a more specific category name.";
      if (
        categories.some((c) => c !== id && comparable(c) === comparable(name))
      )
        return "This category already exists.";
      if (action === "addCategory") categories.push(name);
      else {
        categories[categories.indexOf(id)] = name;
        for (const entry of Object.values(catalogue))
          if (entry.category === id) entry.category = name;
      }
      break;
    }
    case "deleteCategory": {
      if (!categories.includes(id)) return "Category no longer exists.";
      const contents = Object.values(catalogue).filter(
        (i) => i.category === id,
      );
      if (
        contents.length &&
        (!categories.includes(category) || category === id)
      )
        return "Choose another category for these items first.";
      if (
        contents.some((i) =>
          Object.values(catalogue).some(
            (other) =>
              other.category === category &&
              comparable(i.name) === comparable(other.name),
          ),
        )
      )
        return "An item with the same name already exists in the destination. Rename it or choose another category.";
      for (const entry of contents) entry.category = category;
      categories.splice(categories.indexOf(id), 1);
      break;
    }
    case "deleteItem": {
      if (!existing) return "Item no longer exists.";
      delete catalogue[id];
      break;
    }
    case "addItem":
    case "editItem": {
      if (action === "editItem" && !existing) return "Item no longer exists.";
      if (!categories.includes(category)) return "Select a valid category.";
      if (
        Object.entries(catalogue).some(
          ([key, item]) =>
            (action === "addItem" || key !== id) &&
            item.category === category &&
            comparable(item.name) === comparable(name),
        )
      )
        return "That item already exists in this category.";
      const format = String(form.get("format"));
      const labels =
        action === "editItem" && existing
          ? Object.keys(existing.volumes)
          : Object.hasOwn(formats, format)
            ? formats[format]
            : [];
      if (!labels.length) return "Select an item format.";
      const volumes: Record<string, number> = {};
      for (const label of labels) {
        const volume = Number(form.get("volume." + label));
        if (
          !Number.isFinite(volume) ||
          volume < 0.0001 ||
          volume > 200 ||
          Number(volume.toFixed(4)) !== volume
        )
          return "Volume must be between 0.0001 and 200 m³.";
        volumes[label] = volume;
      }
      const handling = Number(form.get("handling"));
      if (
        !Number.isFinite(handling) ||
        handling < 0 ||
        handling > 100000 ||
        Number(handling.toFixed(2)) !== handling
      )
        return "Enter a valid handling fee.";
      const key = action === "editItem" ? id : "item_" + randomUUID();
      catalogue[key] = {
        name,
        category,
        handling,
        volumes,
        twoMovers: form.has("twoMovers"),
        keywords: action === "editItem" ? existing?.keywords : undefined,
      };
      break;
    }
    default:
      return "Unknown catalogue operation.";
  }
  if (!(await storeRules(rules)))
    return "Another session saved changes. Reload this page and try again.";
  revalidatePath("/admin");
  return "";
}
