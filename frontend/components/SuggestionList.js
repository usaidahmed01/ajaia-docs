import { formatTime } from "@/lib/format";
import Avatar from "@/components/Avatar";
import SuggestionStatus from "@/components/SuggestionStatus";

export default function SuggestionList({ suggestions, onOpen }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
      {suggestions.map((suggestion) => (
        <li key={suggestion.id}>
          <button
            onClick={() => onOpen(suggestion)}
            className="flex w-full items-center gap-3 px-4 py-3 text-left -outline-offset-2 hover:bg-accent-soft/40"
          >
            <Avatar name={suggestion.author.name} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">
                {suggestion.note || "No note"}
              </span>
              <span className="block text-xs text-muted">
                {suggestion.author.name}, {formatTime(suggestion.created_at)}
              </span>
            </span>
            <SuggestionStatus suggestion={suggestion} />
          </button>
        </li>
      ))}
    </ul>
  );
}
