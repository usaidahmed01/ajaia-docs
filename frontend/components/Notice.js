/** A full-width message for errors, with an optional action. */
export default function Notice({ children, action, onAction }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
    >
      <p>{children}</p>
      {action && (
        <button className="font-semibold underline" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  );
}
