"use client";

import { useEffect, useState } from "react";
import { MessageSquareDiff } from "lucide-react";
import { api } from "@/lib/api";
import Dialog from "@/components/Dialog";
import Notice from "@/components/Notice";
import SuggestionList from "@/components/SuggestionList";

/** Opens the list of suggestions, with a count of those still waiting. */
export default function SuggestionsButton({ documentId, initialCount, onOpen }) {
  const [suggestions, setSuggestions] = useState(null);
  const [error, setError] = useState(null);
  const [isOpen, setIsOpen] = useState(false);

  const count = suggestions
    ? suggestions.filter((item) => item.status === "pending").length
    : initialCount;

  function load() {
    return api(`/documents/${documentId}/suggestions`).then(setSuggestions);
  }

  // Pick up new suggestions when the user comes back to this tab.
  useEffect(() => {
    const refresh = () =>
      api(`/documents/${documentId}/suggestions`)
        .then(setSuggestions)
        .catch(() => {});
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [documentId]);

  function open() {
    setIsOpen(true);
    setError(null);
    load().catch((failure) => setError(failure.message));
  }

  return (
    <>
      <button
        className="button gap-1.5 px-3 text-[#444b55] hover:bg-hover"
        title="Suggestions"
        onClick={open}
        aria-label={`Suggestions, ${count} waiting`}
      >
        <MessageSquareDiff size={18} />
        <span className="hidden lg:inline">Suggestions</span>
        {count > 0 && (
          <span className="rounded-full bg-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-950">
            {count}
          </span>
        )}
      </button>

      {isOpen && (
        <Dialog title="Suggestions" onClose={() => setIsOpen(false)}>
          <div className="mt-4">
            {error && <Notice>{error}</Notice>}
            {!error && !suggestions && (
              <p role="status" className="text-muted">
                Loading suggestions...
              </p>
            )}
            {suggestions?.length === 0 && (
              <p className="text-muted">
                No suggestions yet. Share this document with someone who
                &quot;Can suggest&quot; and their proposed changes will appear
                here for approval.
              </p>
            )}
            {suggestions?.length > 0 && (
              <SuggestionList suggestions={suggestions} onOpen={onOpen} />
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}
