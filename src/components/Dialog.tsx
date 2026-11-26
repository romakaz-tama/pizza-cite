"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Native <dialog>: focus trap, Esc to close and top-layer rendering for free. */
export function Dialog({
  onClose,
  label,
  className,
  children,
}: {
  onClose: () => void;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
      className={cn(
        "animate-pop-in m-auto w-[calc(100%-1.5rem)] overflow-hidden rounded-3xl p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => ref.current?.close()}
        aria-label="Закрыть"
        className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-white/90 text-xl shadow hover:bg-white"
      >
        ×
      </button>
      {children}
    </dialog>
  );
}
