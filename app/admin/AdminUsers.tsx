"use client";
import { useState, useRef } from "react";
import { saveAdmin } from "./userActions";
const button =
  "rounded-full bg-green-900 px-5 py-3 font-bold text-white hover:bg-green-800 disabled:opacity-50";
const field =
  "mt-1 block w-full rounded-xl border border-stone-300 p-3 font-normal focus:outline-green-800";
export default function AdminUsers({
  me,
  users,
}: {
  me: string;
  users: string[];
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const [action, setAction] = useState({ op: "", target: "" });
  const { op, target } = action;
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  function open(op: string, target = "") {
    setError("");
    setMessage("");
    setAction({ op, target });
    modal.current?.showModal();
  }
  const deleting = op === "delete";
  const title = deleting
    ? "Delete admin"
    : op === "add"
      ? "Add admin"
      : "Edit admin";
  return (
    <>
      <div className="flex items-center justify-between gap-3 pb-4">
        <strong>
          {users.length} {users.length === 1 ? "admin" : "admins"}
        </strong>
        <button className={button} onClick={() => open("add")}>
          Add admin
        </button>
      </div>
      <p role="status" className="text-green-800">
        {message}
      </p>
      <ul>
        {users.map((login) => (
          <li
            key={login}
            className="flex flex-wrap items-center justify-between gap-2 border-t py-4"
          >
            <div className="min-w-0 break-all font-semibold">
              {login}
              {login === me && (
                <span className="ml-2 rounded-full bg-green-100 px-3 py-1 text-xs text-green-900">
                  You
                </span>
              )}
            </div>
            <div className="flex gap-2 font-bold">
              <button
                className="rounded-full border px-4 py-2 hover:bg-stone-100"
                onClick={() => open("edit", login)}
              >
                Edit
              </button>
              {login !== me && (
                <button
                  className="px-3 py-2 text-red-700"
                  onClick={() => open("delete", login)}
                >
                  Delete
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <dialog
        ref={modal}
        aria-labelledby="admin-title"
        className="m-auto w-[min(92vw,28rem)] rounded-2xl p-6 text-green-950 backdrop:bg-black/50"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => setAction({ op: "", target: "" })}
      >
        {op && (
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              setBusy(true);
              setError("");
              try {
                const result = await saveAdmin(data);
                if (result) setError(result);
                else {
                  modal.current?.close();
                  setMessage(
                    deleting
                      ? "Admin deleted."
                      : op === "add"
                        ? "Admin added."
                        : "Admin updated.",
                  );
                }
              } catch {
                setError(
                  "Could not confirm the change. Refresh and check the account list.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <h2 id="admin-title" className="text-2xl font-black">
              {title}
            </h2>
            <input type="hidden" name="op" value={op} />
            <input type="hidden" name="target" value={target} />
            {deleting ? (
              <p className="break-words">
                Delete <strong>{target}</strong> and sign them out on all
                devices? This cannot be undone.
              </p>
            ) : (
              <>
                {op === "edit" && (
                  <p className="text-sm">
                    Saving signs {target === me ? "you" : "this admin"} out on
                    all devices. Leave both new password fields blank to keep
                    the current password.
                  </p>
                )}
                <label className="block font-bold">
                  Admin email
                  <input
                    className={field}
                    name="login"
                    type="email"
                    autoComplete="off"
                    defaultValue={target}
                    required
                    maxLength={254}
                  />
                </label>
                {["password", "confirm"].map((name) => (
                  <label key={name} className="block font-bold">
                    {name === "password"
                      ? "New password (8+ characters)"
                      : "Confirm new password"}
                    <input
                      name={name}
                      type="password"
                      autoComplete="new-password"
                      className={field}
                      required={op === "add"}
                      minLength={8}
                      maxLength={256}
                    />
                  </label>
                ))}
              </>
            )}
            <label className="block border-t pt-4 font-bold">
              Your current password
              <input
                type="password"
                name="current"
                required
                autoComplete="current-password"
                maxLength={256}
                className={field}
              />
            </label>
            {error && (
              <p role="alert" className="text-red-700">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-4">
              <button
                type="button"
                disabled={busy}
                onClick={() => modal.current?.close()}
              >
                Cancel
              </button>
              <button
                disabled={busy}
                className={
                  deleting
                    ? "rounded-full bg-red-700 px-5 py-3 font-bold text-white"
                    : button
                }
              >
                {busy ? "Saving..." : op === "edit" ? "Save changes" : title}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
