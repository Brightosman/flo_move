import { persistent } from "./store";
import AdminUsers from "./AdminUsers";
import { currentAdmin, listAdmins } from "./auth";
import { readRules } from "./rules";
import { fieldsFor } from "./fields";
import { saveRules, resetPassword } from "./actions";
import Catalogue from "./Catalogue";
import VolumeEditor from "./VolumeEditor";

export const tabs = {
  inbox: "Moves",
  email: "Email",
  received: "Email inbox",
  sent: "Sent emails",
  estimates: "Estimator activity",
  pricing: "Pricing",
  margins: "Profit margins",
  catalogue: "Catalogue",
  volumes: "Item volumes",
  costs: "Operating costs",
  users: "Admin users",
  account: "Account",
};
const hints = {
  catalogue:
    "Manage the items and categories shown on both quote forms. Saved quotes keep their original inventory.",
  pricing:
    "Enter charges before VAT. These rates apply to new estimates on both customer pages.",
  margins:
    "Enter target profit as a percentage of revenue before VAT. Long-distance moves use the higher of the volume target and the distance minimum.",
  volumes:
    "Enter packed volume per item in cubic metres. A customer’s exact dimensions take priority. Handling is charged per unit.",
  costs:
    "These private costs determine the minimum profitable price. They are never sent to the public calculator.",
  users:
    "All admins have full dashboard access and can manage other admins. You cannot delete your own account.",
  account: "Changing your password signs you out on all devices.",
};
const field =
  "mt-2 block w-full min-w-0 rounded-xl border border-stone-300 bg-white p-3 text-base font-normal focus:outline-green-800";
const button =
  "rounded-full bg-green-900 px-6 py-3 font-bold text-white hover:bg-green-800";
export default async function Settings({ tab }: { tab: keyof typeof hints }) {
  const rules = await readRules();
  if (!persistent)
    return (
      <section className="rounded-2xl bg-white p-6">
        <h1 className="mb-4 text-3xl font-black">{tabs[tab]}</h1>
        {tab === "account" ? (
          <p>
            Signed in as {await currentAdmin()}. Change FLO_ADMIN_USERNAME and
            FLO_ADMIN_PASSWORD in the server environment and redeploy to update
            access.
          </p>
        ) : (
          <>
            <p className="mb-5 text-sm">
              Read-only settings from the deployed site.
            </p>
            {tab === "catalogue" || tab === "volumes" ? (
              rules.categories.map((category) => (
                <details key={category} className="border-t py-3">
                  <summary className="cursor-pointer font-bold">
                    {category}
                  </summary>
                  {Object.entries(rules.catalogue)
                    .filter(([, v]) => v.category === category)
                    .map(([id, v]) => (
                      <p className="my-3" key={id}>
                        {v.name} ·{" "}
                        {Object.entries(v.volumes)
                          .map(([k, n]) => k + " " + n + " m³")
                          .join(", ")}
                      </p>
                    ))}
                </details>
              ))
            ) : tab === "users" ? null : (
              <dl>
                {fieldsFor(tab, rules).map((f) => (
                  <div
                    key={f.name}
                    className="flex justify-between gap-3 border-t py-3"
                  >
                    <dt>{f.label}</dt>
                    <dd className="font-bold">
                      {f.value}
                      {tab === "margins" ? "%" : ""}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </>
        )}
      </section>
    );
  return (
    <section className="rounded-2xl border bg-white p-5 sm:p-8">
      <h1 className="mb-2 text-3xl font-black">{tabs[tab]}</h1>
      <p className="mb-7 max-w-3xl text-sm text-stone-600">
        {tab === "account" && "Signed in as " + (await currentAdmin()) + ". "}
        {hints[tab]}
      </p>
      {tab === "users" ? (
        <AdminUsers {...await listAdmins()} />
      ) : tab === "catalogue" ? (
        <Catalogue
          catalogue={rules.catalogue}
          categories={rules.categories}
          version={rules.version}
        />
      ) : tab === "account" ? (
        <form action={resetPassword} className="max-w-md space-y-5">
          {[
            ["current", "Current password"],
            ["next", "New password (at least 8 characters)"],
            ["confirm", "Confirm new password"],
          ].map(([key, title]) => (
            <label key={key} className="block text-sm font-bold">
              {title}
              <input
                type="password"
                autoComplete={
                  key === "current" ? "current-password" : "new-password"
                }
                name={key}
                className={field}
                required
                minLength={key === "current" ? 1 : 8}
                maxLength={256}
              />
            </label>
          ))}
          <button className={button}>Change password</button>
        </form>
      ) : (
        <form action={saveRules} key={tab + rules.version}>
          <input type="hidden" name="tab" value={tab} />
          <input type="hidden" name="version" value={rules.version} />
          {tab === "volumes" ? (
            <VolumeEditor
              categories={rules.categories}
              catalogue={rules.catalogue}
            />
          ) : (
            <div className="grid items-end gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {fieldsFor(tab, rules).map((f) => (
                <label key={f.name} className="text-sm font-bold">
                  {f.label}
                  {tab === "margins" ? " (%)" : ""}
                  <input
                    type="number"
                    required
                    name={f.name}
                    defaultValue={f.value}
                    min={f.min}
                    max={f.max}
                    step="0.01"
                    className={field}
                  />
                </label>
              ))}
            </div>
          )}
          <div className="sticky bottom-0 mt-5 flex flex-wrap items-center justify-between gap-3 border-t bg-white py-4">
            <p className="text-sm text-stone-600">
              Saved quotes keep their original amounts.
            </p>
            <button className={button}>Save changes</button>
          </div>
        </form>
      )}
    </section>
  );
}
