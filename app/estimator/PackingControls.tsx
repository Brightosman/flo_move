import { measuredVolume, type Sizes, type Choices } from "./calculation";
import type { Dispatch, SetStateAction } from "react";

type Props = {
  item: {
    id: string;
    name: string;
    options: Record<string, number>;
    option?: string;
  };
  qty: number;
  sizes: Sizes;
  setSizes: Dispatch<SetStateAction<Sizes>>;
  setChoices: Dispatch<SetStateAction<Choices>>;
};

export default function PackingControls({
  item,
  qty,
  sizes,
  setSizes,
  setChoices,
}: Props) {
  const { id, name, options, option } = item;
  const size = sizes[id] ?? ["", "", ""];
  const exact = measuredVolume(size);
  return (
    <div className="mt-3 space-y-2 rounded-xl bg-stone-50 p-3 text-sm font-normal text-stone-700">
      {option && (
        <fieldset className="min-w-0">
          <legend className="mb-1.5 font-bold text-green-950">
            {options.Assembled ? "Transport condition" : "Item size"}
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {Object.keys(options).map((label) => (
              <button
                type="button"
                key={label}
                aria-pressed={option === label}
                onClick={() => setChoices((prev) => ({ ...prev, [id]: label }))}
                className="min-h-10 flex-1 rounded-lg border border-stone-300 bg-white px-2 py-1 text-sm font-semibold aria-pressed:border-green-900 aria-pressed:bg-green-900 aria-pressed:text-white"
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <details>
        <summary className="cursor-pointer py-1 font-semibold text-green-800">
          {exact
            ? size.join(" × ") + " cm · Edit dimensions"
            : "Enter exact dimensions"}
        </summary>
        <p className="mb-2 text-xs">
          Measure one packed item in centimetres. All three measurements
          override the estimated volume.
        </p>
        <div className="grid grid-cols-3 gap-2">
          {["Length", "Width", "Height"].map((label, i) => (
            <label key={label} className="text-xs">
              {label} (cm)
              <input
                aria-label={name + " " + label + " (cm)"}
                type="number"
                min="0.1"
                max="2000"
                step="any"
                className="mt-1 w-full rounded-lg border p-2 text-base"
                value={size[i] ?? ""}
                onChange={(event) => {
                  const next = [size[0] ?? "", size[1] ?? "", size[2] ?? ""];
                  next[i] = event.target.value;
                  setSizes((prev) => ({ ...prev, [id]: next }));
                }}
              />
            </label>
          ))}
        </div>
        <button
          type="button"
          className="mt-2 underline"
          onClick={() => setSizes((prev) => ({ ...prev, [id]: [] }))}
        >
          Clear measurements
        </button>
      </details>
      {exact ? (
        <p className="text-xs">
          Using measured volume instead of the size estimate.
        </p>
      ) : (
        size.some(Boolean) && (
          <p className="text-xs text-amber-900">
            Using estimated volume. Enter three measurements from 0.1 to 2,000
            cm.
          </p>
        )
      )}
      {qty > 1 && (
        <p className="text-xs">These settings apply to all {qty} units.</p>
      )}
    </div>
  );
}
