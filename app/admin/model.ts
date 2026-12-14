export const stages = [
  "New",
  "Quoted",
  "Booked",
  "Completed",
  "Cancelled",
] as const;
export type Stage = (typeof stages)[number];

export type RequestDetails = {
  name: string;
  email: string;
  phone: string;
  pickup: string;
  destination: string;
  date: string;
  notes: string;
  distanceKm: number | null;
  manualDistance: boolean;
  quote: ReturnType<
    typeof import("../api/quote/protectedPricing").calculateQuote
  > | null;
};

export type Job = RequestDetails & {
  id: string;
  received: string;
  status: Stage;
  memo: string;
  version: number;
  scheduled: string;
  price: number | null;
  expense: number | null;
  notification: string;
};
