/** A small sheet of paper that starts a new document. */
export default function StartCard({ icon: Icon, label, hint, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group w-36 shrink-0 text-left disabled:opacity-60"
    >
      <span className="flex h-44 items-center justify-center rounded border border-line bg-surface text-accent transition-colors group-enabled:group-hover:border-accent">
        <Icon size={44} strokeWidth={1.5} />
      </span>
      <span className="mt-2 block text-sm font-medium">{label}</span>
      <span className="block text-xs text-muted">{hint}</span>
    </button>
  );
}
