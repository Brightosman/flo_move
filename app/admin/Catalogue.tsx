"use client";
import { useState, useRef, useEffect } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { changeCatalogue } from "./catalogueActions";
import type { PublicRates } from "../estimator/rates";

const field =
  "mt-1 block w-full min-w-0 rounded-xl border border-stone-300 bg-white p-3 text-base font-normal text-stone-900 focus:outline-green-800";
const button =
  "inline-flex items-center justify-center gap-1.5 rounded-full bg-green-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-green-800 disabled:opacity-50";
type Mode =
  | "addItem"
  | "editItem"
  | "deleteItem"
  | "addCategory"
  | "editCategory"
  | "deleteCategory";
const titles: Record<Mode, string> = {
  addItem: "Add item",
  editItem: "Edit item",
  deleteItem: "Delete item",
  addCategory: "Add category",
  editCategory: "Edit category",
  deleteCategory: "Delete category",
};
export default function Catalogue({
  catalogue,
  categories,
  version,
}: Pick<PublicRates, "catalogue" | "categories" | "version">) {
  const [view, setView] = useState<"Items" | "Categories">("Items");
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [edit, setEdit] = useState<{ mode: Mode; id: string } | null>(null);
  const [format, setFormat] = useState("standard");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const rows = Object.entries(catalogue);
  const matches = rows.filter(
    ([, entry]) =>
      (!filter || entry.category === filter) &&
      entry.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const mode = edit?.mode ?? "addItem";
  const id = edit?.id ?? "";
  const isItem = mode.endsWith("Item");
  const deleting = mode.startsWith("delete");
  const entry = isItem && id ? catalogue[id] : undefined;
  const name = isItem ? entry?.name : id;
  const count = rows.filter(([, i]) => i.category === id).length;
  const labels = entry
    ? Object.keys(entry.volumes)
    : format === "sizes"
      ? ["Small", "Medium", "Large"]
      : format === "assembly"
        ? ["Assembled", "Dismantled"]
        : ["Standard"];
  useEffect(() => {
    if (edit) dialog.current?.showModal();
  }, [edit]);
  function start(mode: Mode, id = "") {
    setEdit({ mode, id });
    setFormat("standard");
    setMessage("");
    setError("");
  }
  function actions(item: boolean, key: string, title: string) {
    return (
      <div className="flex items-center gap-1">
        <button
          className="inline-flex items-center gap-1 rounded-lg px-2 py-2 font-bold hover:bg-green-50"
          aria-label={"Edit " + title}
          onClick={() => start(item ? "editItem" : "editCategory", key)}
        >
          <Pencil size={15} /> Edit
        </button>
        <button
          className="rounded-lg p-2.5 text-red-800 hover:bg-red-50"
          aria-label={"Delete " + title}
          onClick={() => start(item ? "deleteItem" : "deleteCategory", key)}
        >
          <Trash2 size={17} />
        </button>
      </div>
    );
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-xl bg-stone-100 p-1 text-sm font-bold">
          {(["Items", "Categories"] as const).map((v) => (
            <button
              key={v}
              aria-pressed={view === v}
              onClick={() => {
                setView(v);
                setMessage("");
              }}
              className="rounded-lg px-3 py-2 aria-pressed:bg-white aria-pressed:shadow-sm"
            >
              {v} · {v === "Items" ? rows.length : categories.length}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="inline-flex items-center gap-1 rounded-full border border-green-800 px-3 py-2 text-sm font-bold"
            onClick={() => start("addCategory")}
          >
            <Plus size={16} />
            Add category
          </button>
          <button
            className={button}
            disabled={!categories.length}
            onClick={() => start("addItem")}
          >
            <Plus size={16} />
            Add item
          </button>
        </div>
      </div>
      {message && (
        <p role="status" className="mt-4 rounded-lg bg-green-50 p-3">
          {message}
        </p>
      )}
      {view === "Items" ? (
        <>
          <div className="my-4 flex flex-wrap gap-3">
            <input
              className={field + " flex-1 basis-52"}
              type="search"
              aria-label="Find an item"
              placeholder="Find an item"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              aria-label="Filter by category"
              className={field + " sm:w-64"}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          {!matches.length && (
            <p className="py-5 text-sm">
              {!categories.length
                ? "Add a category to start your catalogue."
                : "No items found."}
            </p>
          )}
          {matches.map(([key, i]) => (
            <div
              key={key}
              className="grid items-center gap-2 border-t py-4 text-sm sm:grid-cols-[1.4fr_1.2fr_auto]"
            >
              <div className="min-w-0 break-words">
                <p className="text-base font-bold">{i.name}</p>
                <p className="text-stone-600">{i.category}</p>
              </div>
              <div>
                {Object.entries(i.volumes).map(([label, v]) => (
                  <span className="mr-3 inline-block" key={label}>
                    {label} {Number(v.toFixed(4))} m³
                  </span>
                ))}
                {i.handling > 0 && (
                  <p className="text-stone-600">
                    €{i.handling.toFixed(2)} handling
                  </p>
                )}
              </div>
              {actions(true, key, i.name)}
            </div>
          ))}
        </>
      ) : (
        <div className="mt-5">
          {categories.map((c) => (
            <div
              key={c}
              className="flex flex-wrap items-center justify-between gap-3 border-t py-4 text-sm"
            >
              <button
                className="min-w-0 break-words text-left hover:underline"
                onClick={() => {
                  setQuery("");
                  setFilter(c);
                  setView("Items");
                }}
              >
                <strong className="text-base">{c}</strong> ·{" "}
                {rows.filter(([, i]) => i.category === c).length} items
              </button>
              {actions(false, c, c)}
            </div>
          ))}
        </div>
      )}
      {edit && (
        <dialog
          ref={dialog}
          aria-labelledby="editor-title"
          onCancel={(e) => {
            if (saving) e.preventDefault();
            else setEdit(null);
          }}
          className="m-auto max-h-[90dvh] w-[min(94vw,32rem)] overflow-y-auto rounded-2xl bg-white p-6 text-green-950 shadow-xl backdrop:bg-black/50"
        >
          <form
            className="space-y-4 text-sm font-bold"
            onSubmit={async (e) => {
              e.preventDefault();
              const values = new FormData(e.currentTarget);
              setSaving(true);
              try {
                const failure = await changeCatalogue(values);
                if (failure) {
                  setError(failure);
                  return;
                }
                setEdit(null);
                setView(isItem ? "Items" : "Categories");
                setFilter("");
                setQuery("");
                setMessage(
                  (isItem ? "Item" : "Category") +
                    (deleting
                      ? " deleted."
                      : mode.startsWith("add")
                        ? " added."
                        : " updated."),
                );
              } catch {
                setError(
                  "Could not save. Reload the page and check your session.",
                );
              } finally {
                setSaving(false);
              }
            }}
          >
            <input type="hidden" name="operation" value={mode} />
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="version" value={version} />
            <div className="flex items-center justify-between">
              <h2 id="editor-title" className="text-2xl font-black">
                {titles[mode]}
              </h2>
              <button
                type="button"
                aria-label="Close"
                disabled={saving}
                onClick={() => setEdit(null)}
              >
                <X />
              </button>
            </div>
            {deleting ? (
              <>
                <p className="break-words font-normal">
                  Delete <strong>{name}</strong> from the catalogue? Saved
                  quotes will remain unchanged.
                </p>
                {!isItem && count > 0 && (
                  <label className="block">
                    Move {count} items to
                    <select
                      className={field}
                      required
                      name="category"
                      defaultValue=""
                    >
                      <option value="" disabled>
                        {categories.length > 1
                          ? "Choose a destination"
                          : "Create another category first"}
                      </option>
                      {categories
                        .filter((c) => c !== id)
                        .map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                    </select>
                  </label>
                )}
                <input type="hidden" name="confirm" value="yes" />
              </>
            ) : (
              <>
                <label className="block">
                  {isItem ? "Item name" : "Category name"}
                  <input
                    name="name"
                    className={field}
                    defaultValue={name}
                    required
                    maxLength={isItem ? 80 : 48}
                  />
                </label>
                {isItem && (
                  <>
                    <label className="block">
                      Category
                      <select
                        name="category"
                        className={field}
                        defaultValue={
                          entry?.category || filter || categories[0]
                        }
                        required
                      >
                        {categories.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </label>
                    {!entry && (
                      <label className="block">
                        Volume options
                        <select
                          className={field}
                          name="format"
                          value={format}
                          onChange={(e) => setFormat(e.target.value)}
                        >
                          <option value="standard">One size</option>
                          <option value="sizes">Small, medium and large</option>
                          <option value="assembly">
                            Assembled and dismantled
                          </option>
                        </select>
                      </label>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                      {labels.map((label) => (
                        <label key={label}>
                          {label} (m³)
                          <input
                            type="number"
                            className={field}
                            name={"volume." + label}
                            required
                            step="0.0001"
                            min="0.0001"
                            max="200"
                            defaultValue={
                              entry
                                ? Number(entry.volumes[label].toFixed(4))
                                : ""
                            }
                          />
                        </label>
                      ))}
                      <label>
                        Handling (€)
                        <input
                          type="number"
                          name="handling"
                          className={field}
                          defaultValue={entry?.handling ?? 0}
                          step="0.01"
                          min="0"
                          max="100000"
                          required
                        />
                      </label>
                    </div>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-green-800"
                        name="twoMovers"
                        defaultChecked={entry?.twoMovers}
                      />
                      Require at least two movers
                    </label>
                    <p className="font-normal text-stone-600">
                      Existing heavy-item rules and handling charges can also
                      increase crew size.
                    </p>
                  </>
                )}
              </>
            )}
            {error && (
              <p role="alert" className="text-red-700">
                {error}
              </p>
            )}
            <div className="flex items-center justify-end gap-4 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setEdit(null)}
              >
                Cancel
              </button>
              <button
                disabled={
                  saving ||
                  (!isItem && deleting && count > 0 && categories.length < 2)
                }
                className={
                  deleting
                    ? "rounded-full bg-red-700 px-5 py-3 text-white"
                    : button
                }
              >
                {saving ? "Saving…" : deleting ? titles[mode] : "Save changes"}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}
