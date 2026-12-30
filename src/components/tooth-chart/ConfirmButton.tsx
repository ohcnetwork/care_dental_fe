import { useEffect, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Give removal a second, explicit click without opening a modal over CARE. */
export function ConfirmButton({
  children,
  description,
  confirmation,
  onConfirm,
}: {
  children: ReactNode;
  description?: string;
  confirmation: string;
  onConfirm: () => void;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), 4000);
    return () => window.clearTimeout(timer);
  }, [armed]);
  return (
    <button
      type="button"
      title={description}
      aria-label={armed ? confirmation : description}
      onBlur={() => setArmed(false)}
      onClick={() => {
        if (armed) onConfirm();
        setArmed(!armed);
      }}
      className={cn(
        "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium hover:bg-red-50 hover:text-red-700 print:hidden",
        armed ? "bg-red-50 text-red-700" : "text-(--dental-secondary)",
      )}
    >
      {armed ? confirmation : children}
    </button>
  );
}
