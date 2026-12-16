import { persistent } from "@/app/admin/store";
import { after } from "next/server";
import { recordEstimate } from "@/app/admin/activity";
import { calculateQuote } from "../protectedPricing";
import { readRules, publicRates } from "@/app/admin/rules";

const headers = { "Cache-Control": "private, no-store" };
export async function GET() {
  return Response.json(publicRates(await readRules()), { headers });
}
export async function POST(request: Request) {
  const rules = await readRules();
  try {
    const input = await request.json();
    if (input.version !== undefined && input.version !== rules.version)
      return Response.json({ rates: publicRates(rules) }, { headers });
    const quote = calculateQuote(input, rules);
    const { plan } = quote;
    if (persistent && input.visit)
      after(async () => {
        try {
          await recordEstimate(input, quote);
        } catch {
          console.error("Could not save estimator activity");
        }
      });
    return Response.json(
      {
        ...plan,
        version: rules.version,
      },
      { headers },
    );
  } catch {
    return Response.json({ error: "Check the move details." }, { status: 400 });
  }
}
