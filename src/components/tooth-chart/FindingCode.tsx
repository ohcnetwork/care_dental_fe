import { Check } from "lucide-react";

import { cn } from "@/lib/utils";
import type { Marker } from "@/lib/markers";

/** A second cue beside color, shared by the diagram, controls and record. */
export function FindingCode({
  marker,
  small = false,
}: {
  marker?: Marker;
  small?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center font-bold",
        small
          ? "h-4 min-w-4 rounded px-0.5 text-[10px]"
          : "size-6 rounded-md text-xs",
      )}
      style={{
        backgroundColor: marker?.fill ?? "var(--dental-soft)",
        color: marker?.text ?? "var(--dental-accent)",
      }}
    >
      {marker ? marker.short : <Check className="size-3.5" strokeWidth={3} />}
    </span>
  );
}
