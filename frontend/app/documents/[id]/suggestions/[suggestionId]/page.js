"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { api } from "@/lib/api";
import { compareDocuments, countWords } from "@/lib/compareDocuments";
import { formatTime } from "@/lib/format";
import Avatar from "@/components/Avatar";
import Comparison from "@/components/Comparison";
import DocumentHeader from "@/components/DocumentHeader";
import Notice from "@/components/Notice";
import SuggestionStatus from "@/components/SuggestionStatus";

export default function SuggestionPage() {
  const { id, suggestionId } = useParams();
  const documentUrl = `/documents/${encodeURIComponent(id)}`;
  const apiPath = `/suggestions/${encodeURIComponent(suggestionId)}`;
  const [loaded, setLoaded] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    Promise.all([api(documentUrl), api(apiPath)])
      .then(([document, suggestion]) => {
        setLoaded({ document, suggestion });
        setError(null);
      })
      .catch((failure) => setError(failure.message));
  }, [documentUrl, apiPath]);

  useEffect(load, [load]);

  if (error) {
    return (
      <main className="mx-auto max-w-xl space-y-5 px-5 py-16">
        <Notice action="Try again" onAction={load}>
          {error}
        </Notice>
        <Link href="/documents" className="button button-secondary">
          Back to documents
        </Link>
      </main>
    );
  }
  if (!loaded) {
    return (
      <p role="status" className="p-10 text-center text-muted">
        Opening suggestion...
      </p>
    );
  }
  return (
    <Review
      {...loaded}
      documentUrl={documentUrl}
      apiPath={apiPath}
      onReload={load}
    />
  );
}

function Review({ document, suggestion, documentUrl, apiPath, onReload }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const lines = useMemo(
    () => compareDocuments(suggestion.base_content, suggestion.content),
    [suggestion],
  );
  const count = countWords(lines);
  const hasVisibleChange = lines.some((line) => line.change !== "same");
  const canDecide =
    document.role === "owner" && suggestion.status === "pending";

  async function decide(decision) {
    setBusy(true);
    setError(null);
    try {
      await api(`${apiPath}/${decision}`, { method: "POST" });
      router.push(documentUrl);
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
      if (failure.status === 409) onReload();
    }
  }

  return (
    <div className="min-h-screen">
      <title>{`Suggestion for ${document.title} - Ajaia Docs`}</title>
      <DocumentHeader
        backTo={documentUrl}
        backLabel="Back to the document"
        title={
          <h1 className="truncate px-2 text-lg font-semibold">
            {document.title}
          </h1>
        }
        actions={
          canDecide ? (
            <>
              <button
                className="button button-secondary"
                onClick={() => decide("reject")}
                disabled={busy}
              >
                <X size={18} /> Reject
              </button>
              <button
                className="button button-primary"
                onClick={() => decide("accept")}
                disabled={busy || suggestion.is_outdated}
              >
                <Check size={18} /> Accept
              </button>
            </>
          ) : (
            <SuggestionStatus suggestion={suggestion} />
          )
        }
      />

      <main className="mx-auto max-w-[816px] space-y-4 px-3 py-6 sm:py-10">
        {error && <Notice>{error}</Notice>}
        {suggestion.is_outdated && (
          <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            <strong className="font-semibold">This suggestion is outdated.</strong>{" "}
            The document changed after it was made, so accepting it would erase
            newer work. {suggestion.author.name} can suggest it again from the
            latest version.
          </p>
        )}

        <div className="flex items-start gap-3">
          <Avatar name={suggestion.author.name} size="size-10 text-sm" />
          <div className="min-w-0">
            <p>
              <strong className="font-semibold">{suggestion.author.name}</strong>{" "}
              <span className="text-muted">
                suggested changes {formatTime(suggestion.created_at)}
              </span>
            </p>
            {suggestion.note && (
              <p className="mt-1 break-words whitespace-pre-wrap">
                {suggestion.note}
              </p>
            )}
          </div>
        </div>

        <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium">
          <span className="text-emerald-800">
            {count.added} {count.added === 1 ? "word" : "words"} added
          </span>
          <span className="text-red-800">
            {count.removed} {count.removed === 1 ? "word" : "words"} removed
          </span>
          {!hasVisibleChange && (
            <span className="text-muted">Only list numbering changed.</span>
          )}
        </p>

        <Comparison lines={lines} />
      </main>
    </div>
  );
}
