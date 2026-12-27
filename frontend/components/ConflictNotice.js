/** Shown when someone else changed the document first. */
export default function ConflictNotice({ explanation, copied, onCopy, onReload }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
    >
      <p className="font-semibold">This document was changed somewhere else</p>
      <p className="mt-1">
        {explanation} Copy your text first, then load the latest version.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="button button-secondary" onClick={onCopy}>
          {copied ? "Copied" : "Copy my text"}
        </button>
        <button className="button button-secondary" onClick={onReload}>
          Load latest version
        </button>
      </div>
    </div>
  );
}
