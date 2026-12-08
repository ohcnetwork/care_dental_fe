import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { cn } from "@/lib/utils";

interface SegmentedProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  disabled?: boolean;
  "aria-label": string;
  size?: "sm" | "xs";
}

/** Single-select toggle group: one tab stop, arrows move the selection. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  disabled,
  "aria-label": ariaLabel,
  size = "sm",
}: SegmentedProps<T>) {
  // The group moves focus on arrows; the selection follows it.
  const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const delta = event.key === "ArrowRight" ? 1 : -1;
    onChange(options[(index + delta + options.length) % options.length].value);
  };

  return (
    <ToggleGroup
      aria-label={ariaLabel}
      value={[value]}
      onValueChange={(values) => {
        // Pressing the selected option again must not clear the selection.
        const next = options.find((option) => option.value === values[0]);
        if (next) onChange(next.value);
      }}
      disabled={disabled}
      spacing={0.5}
      className="bg-muted p-0.5"
    >
      {options.map((option, index) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          onKeyDown={(event) => handleKeyDown(event, index)}
          className={cn(
            "text-muted-foreground aria-pressed:bg-background aria-pressed:text-foreground data-pressed:bg-background aria-pressed:shadow-sm",
            size === "sm"
              ? "h-6 min-w-0 px-2.5 text-xs"
              : "h-5 min-w-0 px-2 text-[11px]",
          )}
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
