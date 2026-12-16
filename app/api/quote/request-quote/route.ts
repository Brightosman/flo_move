import {readReplyTo} from "@/app/admin/store";
// app/api/quote/request-quote/route.ts

import { readRules, publicRates } from "@/app/admin/rules";
import { calculateQuote } from "../protectedPricing";
import { persistent,saveRequest, notification } from "@/app/admin/store";
import { Resend } from "resend";
import { CustomerConfirmationEmail } from "@/components/emails/CustomerConfirmationEmail";
import { NextResponse } from "next/server";

const resend = new Resend(process.env.RESEND_API_KEY);

// ---------- Helpers ----------
const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

const nl2brSafe = (v: unknown) =>
  typeof v === "string" ? escapeHtml(v).replace(/\n/g, "<br />") : "";

const eur = (n?: number) => {
  if (typeof n !== "number" || Number.isNaN(n)) return "€0";
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
  }).format(n);
};

type ItemDetailed = {
  id: string;
  name: string;
  volumeM3: number;
  surchargeEUR: number;
  qty: number;
};

// ---------- Main Handler ----------
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    [
      "name",
      "email",
      "phone",
      "pickup",
      "destination",
      "date",
      "notes",
      "size",
      "items",
    ].some(
      (field) =>
        body[field] != null &&
        (typeof body[field] !== "string" ||
          body[field].length >
            (field === "notes" || field === "items" ? 10000 : 500)),
    ) ||
    !body.name?.trim() ||
    !body.email?.trim() ||
    (body.distanceKm != null && !Number.isFinite(body.distanceKm))
  ) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // Detailed requests are repriced from the catalogue. Ignore client totals.
  let checked: ReturnType<typeof calculateQuote> | undefined;
  if (
    body?.itemsDetailed?.length ||
    Object.keys(body?.quantities ?? {}).length
  ) {
    const rules = await readRules();
    if (body.version !== undefined && body.version !== rules.version)
      return NextResponse.json(publicRates(rules), { status: 409 });
    try {
      checked = calculateQuote(
        {
          ...body,
          distanceKm: body.distanceKm ?? null,
        },
        rules,
      );
      body.itemsDetailed = checked.items;
      body.totals = body.distanceKm == null ? {} : checked.totals;
      body.pricing = rules.pricing;
    } catch {
      return NextResponse.json(
        { error: "Invalid move details" },
        { status: 400 },
      );
    }
  } else {
    body.totals = {};
  }

  // Old payload fields (back-compat)
  const name: string = body?.name ?? "";
  const email: string = body?.email ?? "";
  const phone: string = body?.phone ?? "";
  const pickup: string = body?.pickup ?? "";
  const destination: string = body?.destination ?? "";
  const date: string = body?.date ?? "";
  const size: string = body?.size ?? "";
  const itemsStr: string = body?.items ?? ""; // old free-text items
  const notes: string = body?.notes ?? "";

  // New estimator fields
  const distanceKm: number = body?.distanceKm ?? 0;
  const driveDurationMin: number = body?.driveDurationMin ?? 0;
  const quantities: Record<string, number> = body?.quantities ?? {};
  const itemsDetailed: ItemDetailed[] = Array.isArray(body?.itemsDetailed)
    ? body.itemsDetailed
    : [];

  const totals: {
    items?: number;
    volumeM3?: number;
    handlingSurchargesEUR?: number;
    distanceCostEUR?: number;
    accessCostEUR?: number;
    weekendEUR?: number;
    rangeLowEUR?: number;
    rangeHighEUR?: number;
    subtotalEUR?: number;
    vatEUR?: number;
    totalEUR?: number;
  } = body?.totals ?? {};

  const pricing = body?.pricing ?? {};

  // ---------- Build the HTML ----------
  const hasQuantities = quantities && Object.keys(quantities).length > 0;
  const hasItemsDetailed = itemsDetailed.length > 0;

  const itemsHtml = hasItemsDetailed
    ? `
        <h3 style="margin:12px 0 6px">Items</h3>
        <table cellpadding="6" cellspacing="0" style="border-collapse:collapse;border:1px solid #eee;">
          <thead>
            <tr style="background:#f8f8f8">
              <th align="left">Item</th>
              <th align="right">Qty</th>
              <th align="right">m³ each</th>
              <th align="right">m³ total</th>
              <th align="right">Surcharge each</th>
              <th align="right">Surcharge total</th>
            </tr>
          </thead>
          <tbody>
            ${itemsDetailed
              .map((it) => {
                const volTotal = (it.volumeM3 || 0) * (it.qty || 0);
                const surTotal = (it.surchargeEUR || 0) * (it.qty || 0);
                return `
                <tr>
                  <td>${escapeHtml(it.name)}</td>
                  <td align="right">${it.qty}</td>
                  <td align="right">${(it.volumeM3 ?? 0).toFixed(6).replace(/\.?0+$/, "")}</td>
                  <td align="right">${volTotal.toFixed(6).replace(/\.?0+$/, "")}</td>
                  <td align="right">${eur(it.surchargeEUR)}</td>
                  <td align="right">${eur(surTotal)}</td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      `
    : hasQuantities
      ? `
        <h3 style="margin:12px 0 6px">Items</h3>
        <table cellpadding="6" cellspacing="0" style="border-collapse:collapse;border:1px solid #eee;">
          <thead>
            <tr style="background:#f8f8f8">
              <th align="left">Item ID</th>
              <th align="right">Qty</th>
            </tr>
          </thead>
          <tbody>
            ${Object.entries(quantities)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(
                ([id, qty]) =>
                  `<tr><td>${escapeHtml(id)}</td><td align="right">${qty}</td></tr>`,
              )
              .join("")}
          </tbody>
        </table>
      `
      : itemsStr
        ? `<p><strong>Items to Move:</strong><br/>${nl2brSafe(itemsStr)}</p>`
        : `<p><strong>Items to Move:</strong> (not specified)</p>`;

  const totalsHtml =
    totals && Object.keys(totals).length > 0
      ? `
        <h3 style="margin:12px 0 6px">Estimator Totals</h3>
        <table cellpadding="6" cellspacing="0" style="border-collapse:collapse;border:1px solid #eee;">
          <tbody>
            <tr><td>Items</td><td align="right"><strong>${totals.items ?? 0}</strong></td></tr>
            <tr><td>Total volume</td><td align="right"><strong>${(totals.volumeM3 ?? 0).toFixed(6).replace(/\.?0+$/, "")} m³</strong></td></tr>
            <tr><td>Handling surcharges</td><td align="right"><strong>${eur(totals.handlingSurchargesEUR)}</strong></td></tr>
            <tr><td>Distance cost</td><td align="right"><strong>${eur(totals.distanceCostEUR)}</strong></td></tr>
            <tr><td>Access surcharges</td><td align="right"><strong>${eur(totals.accessCostEUR)}</strong></td></tr>
            <tr><td>Weekend premium</td><td align="right">${eur(totals.weekendEUR ?? 0)}</td></tr>
            <tr><td>Subtotal</td><td align="right"><strong>${eur(totals.subtotalEUR)}</strong></td></tr>
            ${
              typeof totals.vatEUR === "number"
                ? `<tr><td>VAT</td><td align="right"><strong>${eur(totals.vatEUR)}</strong></td></tr>`
                : ""
            }
            ${typeof totals.rangeLowEUR === "number" && typeof totals.rangeHighEUR === "number" ? `<tr><td>Customer range</td><td align="right">${eur(totals.rangeLowEUR)} – ${eur(totals.rangeHighEUR)}</td></tr>` : ""}
            <tr><td>Calculated estimate</td><td align="right"><strong>${eur(totals.totalEUR)}</strong></td></tr>
          </tbody>
        </table>
      `
      : "";

  const distanceHtml =
    distanceKm > 0 || body?.distanceKm === 0
      ? `<p><strong>Distance${body?.manualDistance ? " (manual)" : ""}:</strong> ${Number(distanceKm.toFixed(3))} km${
          driveDurationMin ? ` (~${Math.round(driveDurationMin)} min)` : ""
        }</p>`
      : "";

  const pricingHtml =
    pricing && Object.keys(pricing).length > 0
      ? `
        <h3 style="margin:12px 0 6px">Pricing Settings</h3>
        <pre style="background:#f6f6f6;padding:8px;border-radius:8px;white-space:pre-wrap;">${escapeHtml(
          JSON.stringify(pricing, null, 2),
        )}</pre>
      `
      : "";

  let costHtml = "";
  if (checked && typeof body.distanceKm === "number") {
    const { plan, cost, margin, originalMargin, target } = checked;
    const balance = plan.preMin - cost.total;
    const status = (pct: number) =>
      pct < 0
        ? "🔴 Loss"
        : pct < 10
          ? "🟠 Very low"
          : pct < 20
            ? "🟠 Low"
            : pct < 30
              ? "🟢 Healthy"
              : "🟢 Strong";
    costHtml = `<h3>Internal cost check · estimates only</h3>
      <p>Allow ${cost.hours.toFixed(1)} hours for ${plan.movers} movers including return travel.
      Labour ${eur(cost.labour)}, vehicle and overhead ${eur(cost.vehicle)}.
      Estimated cost ${eur(cost.total)}. Pre-VAT balance ${eur(balance)}.</p>
      <p>Original margin: ${status(originalMargin)} (${originalMargin.toFixed(1)}%).
      Target: ${target}%. Protected margin: ${status(margin)} (${margin.toFixed(1)}%).</p>
      <p>Check actual wages, depot travel, access, insurance, tolls and payload before confirming.</p>`;
  }

  const companyHtml = `
    <h2>New Quote Request from ${escapeHtml(name)}</h2>
    <p><strong>Email:</strong> ${escapeHtml(email)}</p>
    <p><strong>Phone:</strong> ${escapeHtml(phone)}</p>
    <p><strong>Pickup:</strong> ${escapeHtml(pickup)}</p>
    <p><strong>Destination:</strong> ${escapeHtml(destination)}</p>
    <p><strong>Moving Date:</strong> ${escapeHtml(date)}</p>
    ${size ? `<p><strong>Size:</strong> ${escapeHtml(size)} m²</p>` : ""}
    ${hasItemsDetailed && body?.distanceKm === null ? "<p>Driving distance pending. Please calculate travel before quoting.</p>" : distanceHtml}
    ${itemsHtml}
    ${totalsHtml}
    ${costHtml}
    ${pricingHtml}
    ${
      notes
        ? `<h3 style="margin:12px 0 6px">Additional Notes</h3><p>${nl2brSafe(
            notes,
          )}</p>`
        : ""
    }
    <hr />
    <p>This message was sent automatically from the FloRemoval website.</p>
  `;

  let id: string | undefined;
  try {
    if(persistent)id = await saveRequest({
      name,
      email,
      phone,
      pickup,
      destination,
      date,
      notes: [itemsStr, notes].filter(Boolean).join("\n"),
      distanceKm: body.distanceKm ?? null,
      manualDistance: !!body.manualDistance,
      quote: checked ?? null,
    });
  } catch {
    console.error(
      "Could not save request to FloRemoval admin. Falling back to email.",
    );
  }

  let delivered = false;
  try {
    const result = await resend.emails.send({
      from: "FloRemoval Ireland <noreply@notifications.floremoval.com>",
      to: ["brichiile@gmail.com", "emmanuelabudu53@gmail.com"],
      subject: "New Moving Quote Request",
      html: companyHtml,
    });
    delivered = !result.error;
  } catch {
    console.error("Company notification failed");
  }
  if (id)
    await notification(id, delivered ? "Sent" : "Failed").catch(() =>
      console.error("Notification status unavailable"),
    );
  if (!id && !delivered)
    return NextResponse.json(
      { message: "Unable to receive request" },
      { status: 503 },
    );
  try {
    await resend.emails.send({
      from: "FloRemoval Ireland <noreply@notifications.floremoval.com>",
      replyTo: (await readReplyTo().catch(()=>process.env.FLO_REPLY_TO))||undefined,
      to: [email],
      subject: "We Received Your Moving Quote Request",
      react: CustomerConfirmationEmail({ name }),
    });
  } catch {
    console.error("Confirmation email failed");
  }
  return NextResponse.json({ message: "Quote request received" });
}
