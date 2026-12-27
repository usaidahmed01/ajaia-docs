const VIEWS = {
  pending: { text: "Waiting", className: "bg-amber-100 text-amber-900" },
  outdated: { text: "Outdated", className: "bg-slate-200 text-slate-800" },
  accepted: { text: "Accepted", className: "bg-emerald-100 text-emerald-900" },
  rejected: { text: "Rejected", className: "bg-red-100 text-red-900" },
};

export default function SuggestionStatus({ suggestion }) {
  const view = VIEWS[suggestion.is_outdated ? "outdated" : suggestion.status];
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${view.className}`}
    >
      {view.text}
    </span>
  );
}
