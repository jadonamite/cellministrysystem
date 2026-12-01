import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const inputCls =
  "h-11 w-full rounded-full border border-input bg-card px-4 text-[0.9375rem] outline-none placeholder:text-label-3 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-[0.8125rem] font-medium text-label-2">{label}</span>
      {children}
      {hint && <span className="text-[0.75rem] text-label-3">{hint}</span>}
    </label>
  );
}

/** Two or more side-by-side choices, one picked. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string; hint?: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "grid min-h-11 gap-0.5 rounded-2xl border px-4 py-2.5 text-left transition-colors",
            value === o.value ? "border-foreground bg-muted" : "border-border hover:border-label-3"
          )}
        >
          <span className="text-[0.9375rem] font-semibold">{o.label}</span>
          {o.hint && <span className="text-[0.75rem] text-label-2">{o.hint}</span>}
        </button>
      ))}
    </div>
  );
}

export function FormError({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p role="alert" className="text-[0.8125rem] text-destructive">
      {text}
    </p>
  );
}
