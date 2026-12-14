import Link from "next/link";
import { notFound } from "next/navigation";
import { seo, JsonLd, origin } from "../../seo";

const services = {
  "galway-removals": {
    title: "House & Apartment Removals in Galway",
    description:
      "Plan a Galway move from a city apartment to a house in Salthill, Oranmore or elsewhere in the county. Check access, parking and key handover times.",
    intro:
      "Moving out of a shared apartment near Galway city centre? Start with a list of what belongs to you. A room move with a desk, a mattress and several boxes needs a different plan from a full house clearance.",
    steps: [
      [
        "Separate shared items",
        "Check whether the bed, shelves and desk stay with the landlord. Label your boxes by destination, particularly if housemates are moving on the same day.",
      ],
      [
        "Find the loading entrance",
        "For a city apartment, send the entrance used for deliveries, the floor and any lift booking window. If the van has to stop around the corner, estimate the walking distance from the entrance.",
      ],
      [
        "Coordinate the handover",
        "For a move from Salthill to Oranmore, for example, work back from when you can collect the new keys. For a rural delivery, add the Eircode and explain any narrow gateway or limited turning space.",
      ],
    ],
    related: "packing-services",
    label: "Packing a room or a full home",
  },
  "limerick-removals": {
    title: "House & Office Removals in Limerick",
    description:
      "Moving home or relocating an office in Limerick? Plan a phased move, coordinate collection windows and request a quote for transport around the city or beyond.",
    intro:
      "An office move from Limerick city centre to Castletroy can involve two separate building managers and two loading windows. Confirm both before you choose a start time. The same planning helps when moving between apartment blocks.",
    steps: [
      [
        "Group the inventory by room",
        "Count desks, monitors, chairs and archive boxes by team. For a home move, use bedroom names instead. Mark anything that needs to be in place first at the destination.",
      ],
      [
        "Agree on access at both buildings",
        "Ask each building manager when the lift and loading area are available. Note any height restriction at the entrance and whether the van can unload close to the door.",
      ],
      [
        "Set the order of delivery",
        "For a phased relocation, label equipment by workstation and identify the first desks needed for reopening. Ask for separate collection times if some rooms must remain in use.",
      ],
    ],
    related: "office-removals",
    label: "Office relocation planning",
  },
  "waterford-removals": {
    title: "Furniture & House Removals in Waterford",
    description:
      "Arrange a furniture delivery or a house move in Waterford, Tramore or Dungarvan. Check large items, collection points and access before requesting a quote.",
    intro:
      "A furniture delivery from Waterford city to Tramore might involve just one sofa. If you are also collecting a table from a second address, tell us before booking so the route and load order include both stops.",
    steps: [
      [
        "Measure the largest piece",
        "Record the packed length, width and height. For a corner sofa, check whether the sections separate and measure each one. Include the dimensions of any narrow hallway at delivery.",
      ],
      [
        "List every collection point",
        "Enter the main pickup and delivery in the calculator. Put additional stops, seller availability and collection references in your notes so we can confirm the full route.",
      ],
      [
        "Prepare for the final approach",
        "For a county move towards Dungarvan, include the Eircode and let us know about gates, steep drives or a long carry. Agree which room each item goes into before unloading.",
      ],
    ],
    related: "furniture-removals",
    label: "Measuring furniture for transport",
  },
  "packing-services": {
    title: "Packing Services for Moves in Ireland",
    description:
      "Choose full packing, help with selected rooms or packing for fragile items. Find out what to set aside and how to request a packing quote.",
    intro:
      "You can pack everyday items yourself and leave the glassware to us, or ask us to pack the whole property. Tell us which rooms you need help with so we can allow enough time before loading.",
    steps: [
      [
        "Choose what needs packing",
        "For a kitchen, count the cupboards and drawers and flag anything fragile, such as a glass cabinet or a dinner set. For an office, count filing cabinets, monitors and boxes of documents separately.",
      ],
      [
        "Keep essentials within reach",
        "Set aside keys, medicines, chargers, important papers and anything you will need on the first night. Mark these items clearly so they stay out of the moving boxes.",
      ],
      [
        "Plan the unpacking",
        "Give each box a destination room and a short description. If you have already packed some boxes, tell us how many are ready and what remains. Ask us to confirm materials and packing time in your quote.",
      ],
    ],
    related: "house-removals",
    label: "House removals",
  },
  "furniture-removals": {
    title: "Furniture Removals in Ireland",
    description:
      "Moving a sofa, wardrobe or dining set? Check measurements, doorways, stairs and lift access before requesting a furniture transport quote.",
    intro:
      "A sofa can fit in the van and still be difficult to carry through a stairwell. For a single delivery or several large pieces, the route from the room to the van matters at both properties.",
    steps: [
      [
        "Measure each piece",
        "Measure the widest, highest and deepest points, including projecting arms or handles. If the piece separates, note which parts come off and measure each packed section.",
      ],
      [
        "Check the carrying route",
        "Check door openings, tight turns, landings and lift dimensions. Tell us about steps outside, basement access and how far the van will be from the entrance.",
      ],
      [
        "Agree on preparation",
        "Mention glass panels, stone tops or heavy solid wood. If you need help dismantling or reassembling an item, include that in your request so we can confirm the work before collection.",
      ],
    ],
    related: "packing-services",
    label: "Packing services",
  },
  "long-distance-removals": {
    title: "Long Distance Removals Across Ireland",
    description:
      "Plan a move between Irish counties. Check how travel distance, van loads, collection access and key handover times affect your moving quote.",
    intro:
      "When moving between counties, plan around the time you can leave your old property and the earliest time you can get into the new one. A delayed key handover can affect the whole journey.",
    steps: [
      [
        "Map out both stops",
        "For a Dublin to Cork move, for example, include both Eircodes and any restrictions at each entrance. A timed loading bay at pickup or a lift booking at delivery affects the schedule.",
      ],
      [
        "Estimate the load",
        "Count the boxes in each room and add larger items individually. Use packed dimensions for bulky pieces. If the inventory needs more than one load, ask how the extra travel affects the price.",
      ],
      [
        "Confirm the timing",
        "Tell us when the keys will be available and whether there is a deadline to vacate. If collection and delivery cannot happen on the same day, ask about storage before confirming the move.",
      ],
    ],
    related: "storage-solutions",
    label: "Storage between moves",
  },
  "storage-solutions": {
    title: "Storage Between Moves in Ireland",
    description:
      "Need a gap between collection and delivery? Estimate storage volume, prepare your inventory and ask FloRemoval about short or long-term options.",
    intro:
      "If your lease ends before the next property is ready, start with two dates. When must your belongings leave, and when can they arrive? An approximate delivery window is useful if the handover is uncertain.",
    steps: [
      [
        "Work out how much space you need",
        "Separate the items going into storage from the ones travelling with you. Add only the storage items to the volume calculator and keep a numbered list of boxes.",
      ],
      [
        "Plan for access",
        "Keep everyday essentials with you. If you will need to retrieve anything before delivery, tell us when you enquire so we can check what access is available.",
      ],
      [
        "Ask for a breakdown",
        "Request separate figures for collection, storage and final delivery. Confirm availability, the minimum term, any restrictions on stored items and the cost of extending your dates. The moving calculator does not include storage fees.",
      ],
    ],
    related: "furniture-removals",
    label: "Furniture transport",
  },
};
type Props = { params: Promise<{ service: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(services).map((service) => ({ service }));
}
function getService(key: string) {
  if (!Object.hasOwn(services, key)) notFound();
  return services[key as keyof typeof services];
}
export async function generateMetadata({ params }: Props) {
  const { service } = await params;
  const item = getService(service);
  return seo("/services/" + service, item.title, item.description);
}
export default async function Service({ params }: Props) {
  const { service } = await params;
  const item = getService(service);
  return (
    <article className="mx-auto max-w-4xl py-10 text-green-950 sm:py-16">
      <JsonLd
        data={{
          "@type": "Service",
          name: item.title,
          url: origin + "/services/" + service,
          description: item.description,
          areaServed:
            (
              {
                "galway-removals": "Galway, Ireland",
                "limerick-removals": "Limerick, Ireland",
                "waterford-removals": "Waterford, Ireland",
              } as Record<string, string>
            )[service] || "Ireland",
          provider: {
            "@type": "MovingCompany",
            "@id": origin + "/#company",
            name: "FloRemoval",
            url: origin,
          },
        }}
      />
      <nav aria-label="Breadcrumb" className="mb-6 text-sm font-bold">
        <Link href="/">Home</Link> /{" "}
        <Link href="/services">Moving services</Link>
      </nav>
      <h1 className="text-4xl font-black tracking-tight sm:text-5xl">
        {item.title}
      </h1>
      <p className="my-6 text-lg leading-8 text-stone-700">{item.intro}</p>
      <div className="mb-8 flex flex-wrap items-center gap-6 font-bold">
        <Link
          href={"/quote"}
          className="rounded-full bg-green-900 px-6 py-3 text-white"
        >
          Request a quote
        </Link>
        <a href="tel:+353899703503">Call 089 970 3503</a>
      </div>
      {item.steps.map(([heading, body], i) => (
        <section key={heading} className="flex items-start gap-5 border-t py-7">
          <span
            aria-hidden
            className="rounded-full bg-green-50 px-4 py-2 font-bold"
          >
            {i + 1}
          </span>
          <div>
            <h2 className="mb-2 text-xl font-bold">{heading}</h2>
            <p className="leading-7 text-stone-700">{body}</p>
          </div>
        </section>
      ))}
      <div className="flex flex-wrap gap-6 rounded-xl bg-green-50 p-6 font-semibold underline">
        <Link href="/estimator">Estimate volume and moving costs</Link>
        <Link href={"/services/" + item.related}>{item.label}</Link>
        <Link href="/contact">Ask a question</Link>
      </div>
    </article>
  );
}
