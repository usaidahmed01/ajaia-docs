"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/** Native modal dialog: traps focus, closes on Escape. Render it to open it. */
export default function Dialog({ title, onClose, children, wide }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    // Start in the main field when there is one, not on the close button.
    dialog.querySelector("[data-autofocus]")?.focus();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={`w-[calc(100%-2rem)] ${wide ? "max-w-lg" : "max-w-md"} rounded-2xl bg-surface p-6 text-ink shadow-2xl backdrop:bg-ink/40`}
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id="dialog-title" className="min-w-0 text-xl break-words">
          {title}
        </h2>
        <button
          className="icon-button -mt-2 -mr-2"
          aria-label="Close"
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
