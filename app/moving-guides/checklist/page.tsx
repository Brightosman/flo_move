import Link from "next/link";
import { seo } from "../../seo";
export const metadata = seo(
  "/moving-guides/checklist",
  "Moving House Checklist for Ireland",
  "Follow a practical timeline for moving home in Ireland. Plan parking, measure furniture, book lift access and prepare for the key handover.",
);
export default function Checklist() {
  return (
    <article>
      <Link href="/moving-guides">Moving guides</Link>
      <h1>Moving house checklist for Ireland</h1>
      <p>
        Start with the two times that determine the day’s schedule. When must
        you return your old keys, and when can you open the new front door? If
        there is a gap, discuss waiting time or{" "}
        <Link href="/services/storage-solutions">storage between moves</Link>{" "}
        before you book.
      </p>
      <h2>Four weeks before moving</h2>
      <p>
        Walk through each room and separate what you are taking, selling and
        leaving behind. Include the attic, shed and balcony. Measure large items
        in their packed form. Take a photo of any narrow landing or sharp turn
        and check the lift door at both addresses.
      </p>
      <p>
        Use the <Link href="/moving-guides/costs">moving cost examples</Link> to
        prepare a budget. Request a quote with both Eircodes, a preferred date
        and the items that need dismantling.
      </p>
      <h2>Two weeks before moving</h2>
      <p>
        Check where a van can stop and whether the building manager needs to
        reserve a loading bay or lift. Confirm those times with the movers.
        Arrange utility transfers, broadband installation and a way to receive
        mail at your new address.
      </p>
      <h2>During the final week</h2>
      <p>
        Pack one room at a time. Label the top and side of each box with the
        destination room and a number. Keep a matching list on your phone. If
        you need <Link href="/services/packing-services">help packing</Link>,
        agree which rooms the team will handle.
      </p>
      <h2>The evening before</h2>
      <p>
        Keep keys, documents, chargers, medicines and first-night essentials in
        a separate bag. Check the final box count and tell the crew about any
        added items. Send the entrance location if the Eircode points to the
        wrong side of the building.
      </p>
      <h2>On moving day</h2>
      <p>
        Show the crew what stays behind. Check cupboards and storage spaces
        before returning the keys. Photograph the meter readings at both
        properties. At delivery, tick off each numbered box and check the
        furniture with the team before they leave.
      </p>
    </article>
  );
}
