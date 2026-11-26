"use client";

export function QuantityStepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-1 rounded-full bg-stone-100 p-1">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        aria-label={value === 1 ? "Удалить" : "Уменьшить"}
        className="grid size-7 place-items-center rounded-full text-lg leading-none text-brand-600 hover:bg-white"
      >
        −
      </button>
      <span className="w-6 text-center text-sm font-semibold tabular-nums">{value}</span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= 50}
        aria-label="Увеличить"
        className="grid size-7 place-items-center rounded-full text-lg leading-none text-brand-600 hover:bg-white disabled:opacity-40"
      >
        +
      </button>
    </div>
  );
}
