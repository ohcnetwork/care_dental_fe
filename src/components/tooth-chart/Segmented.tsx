import { useRef } from "react";

import { cn } from "@/lib/utils";

interface SegmentedProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: readonly { value: T; label: string }[];
  disabled?: boolean;
  "aria-label": string;
}

/** ARIA radiogroup: one tab stop, arrows move the selection. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  disabled,
  "aria-label": ariaLabel,
}: SegmentedProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedIndex = Math.max(
    options.findIndex((option) => option.value === value),
    0,
  );

  const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const delta = event.key === "ArrowRight" ? 1 : -1;
    const next = (index + delta + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };

  return (
    <>
      <select
        aria-label={ariaLabel}
        disabled={disabled}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="h-9 max-w-24 rounded-lg border border-(--dental-line) bg-white px-1 text-[13px] font-semibold @max-[600px]:max-w-none @max-[600px]:min-w-0 @max-[600px]:flex-1 @max-[600px]:px-2 @3xl:hidden"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <div
        role="radiogroup"
        aria-label={ariaLabel}
        className="hidden gap-0.5 rounded-[10px] bg-slate-100 p-1 @3xl:inline-flex"
      >
        {options.map((option, index) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              ref={(element) => {
                refs.current[index] = element;
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={index === selectedIndex ? 0 : -1}
              disabled={disabled}
              onClick={() => onChange(option.value)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                "font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-[var(--color-primary-500,#22c55e)] focus-visible:outline-none focus-visible:ring-inset disabled:cursor-not-allowed disabled:opacity-60",
                "min-h-9 rounded-lg px-3 py-1.5 text-[13px]",
                selected
                  ? "bg-white text-(--dental-ink) shadow-xs ring-1 ring-slate-200/75"
                  : "text-(--dental-secondary) hover:bg-slate-200",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </>
  );
}
