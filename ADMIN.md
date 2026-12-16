# FloRemoval admin without a database

Set FLO_ADMIN_USERNAME and FLO_ADMIN_PASSWORD as server-only variables in Vercel Production and redeploy. Use .env.local for development. The password must have at least eight characters. Use a unique random password and never commit credentials. FLO_ADMIN_KEY is optional additional signing material. Changes to credentials invalidate signed cookies on redeployment. Sessions expire after eight hours. Sign out clears the local cookie.

The default mode never opens a database. Both calculators use bundled rates and inventory. Settings are read-only. Configure RESEND_API_KEY for customer requests and dashboard mail. FLO_REPLY_TO sets the customer reply address. The office receives quote requests by email. Bookings, estimator history and custom templates are not persisted. Existing database records are left untouched.

## Optional legacy database mode

The following instructions apply only with FLO_USE_DATABASE=true. This mode uses separate database accounts and does not use the environment login above.

Visit /admin and sign in as admin@admin.com. Run npm run admin:password in the project directory to display the initial local password privately. On a fresh checkout the first run creates FLO_ADMIN_KEY in .env.local. Restart Next.js after changing the key. The initial password derives from the signing key and works only until changed. The admin account is created on first sign-in and stores a salted password hash. Use Account to change the password and invalidate existing sessions. Replacing the signing key invalidates sessions without resetting an existing password.

For production use a separate random 32-byte FLO_ADMIN_KEY and HTTPS. To retrieve a fresh database’s initial password on a trusted machine, run the script with the same signing key in that machine’s private .env.local. Never share the signing key. Change the initial password after the first login.

Use Pricing for rates and thresholds, Profit margins for the six profit targets, Item volumes for packed sizes and handling charges, and Operating costs for private cost assumptions. Percentages use whole percentage units (25 means 25%). Each section saves separately. Pricing changes take effect on new server estimates. A stale submission must be reviewed again. Earlier saved quotes keep their recorded price and cost snapshots.

Each session lasts eight hours. All admins have full access. Under Admin users, confirm changes with your own password. Editing or deleting an account ends its sessions. You cannot delete yourself. Renaming or deleting the initial login does not recreate it. Share new credentials privately. No invitations are sent. Sign out on shared devices. The inbox starts with requests received after installation. Changing a status or a price does not send an email. Recorded profit includes only completed jobs with both an agreed price and actual costs, excluding VAT.

On Windows the SQLite database defaults to %LOCALAPPDATA%/FloRemoval/data/admin.db. On other local hosts it defaults to .flo-data/admin.db. Set FLO_DATA_DIR to an absolute, private persistent directory to override this. Do not put the database in public or source control. Restrict access and back up the database securely.

On Vercel or another serverless host configure TURSO_DATABASE_URL and TURSO_AUTH_TOKEN for a private Turso database and set FLO_ADMIN_KEY separately. The table is created on first use. Switching databases does not migrate local records. The calculator needs a working database to read rates. If saving a job fails after calculation, the request route falls back to the existing company email notification. Check the admin inbox and mail delivery after deployment.

Never use NEXT_PUBLIC_ for admin or database secrets. The public sign-in and signup pages cannot grant admin access.

## Catalogue

Use Admin → Catalogue to add, edit or remove items and categories. New items can have one volume, small/medium/large volumes, or assembled/dismantled volumes. Use Item volumes to update several entries together. The two-mover option is a minimum. Heavy-item, handling and larger-load rules can require additional crew.

Empty categories stay in admin until an item is added. Deleting a populated category requires moving its items to another category. Deleting an item removes it from future selections and presets. Existing saved quotes retain their original item descriptions and amounts. New items do not automatically join property-size presets. Edits take effect on the next catalogue refresh.


## Estimator activity

Use Refresh to load new visits. Each page shows up to 25 visits from the last 90 days. A valid estimate is saved after 10 seconds without pricing changes. Hiding or leaving the page also attempts to save any pending estimate. Price previews still run immediately. Each save sends a separate pricing request for server verification. Revisions update the same visit and stale revisions are ignored. Cleanup runs on the first activity write each UTC day, removing records older than 90 days at UTC midnight. On idle days expired records stay hidden until the next cleanup. Submitted move requests are stored separately.

## Customer email

Select Email or open a saved move and choose Email customer. Starter templates can be saved as shared copies from Manage template. Keep personal details in the separate fields. Review email resolves the placeholders and Send email submits one message to Resend. The estimate field requires a known distance or manual entry. Sending does not change move status. Set Reply-To email in the Email tab and select Save Reply-To. This shared address applies immediately to dashboard emails and automatic customer confirmations. Clear and save to restore the FLO_REPLY_TO environment default. Without it, the existing no-reply sender is used. Check delivery in Resend.
The Sent emails tab reads the history available in Resend for noreply@notifications.floremoval.com. The API key needs read access. Pages are fetched on demand and message content is displayed as plain text. This is not a permanent archive.
Email inbox reads incoming Resend messages on demand. In Resend, open Emails, Receiving, then Receiving address in the three-dot menu. Save replies@YOUR-SUBDOMAIN.resend.app as Reply-To under Email, replacing the example subdomain. This inbox filters managed addresses by the current Reply-To, so switching addresses hides mail for the previous managed address. Replies target the first Reply-To or the sender and use the original Message-ID for threading when available. Attachment names are shown. Open Resend to access the files.
