"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { EditorContent } from "@tiptap/react";
import { Send } from "lucide-react";
import { api } from "@/lib/api";
import { useCopyText, useDocumentEditor } from "@/lib/useDocumentEditor";
import ConflictNotice from "@/components/ConflictNotice";
import Dialog from "@/components/Dialog";
import DocumentHeader from "@/components/DocumentHeader";
import DocumentTitle from "@/components/DocumentTitle";
import EditorToolbar from "@/components/EditorToolbar";
import Notice from "@/components/Notice";
import RoleBadge from "@/components/RoleBadge";
import SuggestionList from "@/components/SuggestionList";

const LEAVE_WARNING = "Your suggestion has not been sent. Leave and lose it?";

/** Suggesters edit a private draft here. The document itself stays the same. */
export default function SuggestionEditor({ document: initial, onReload }) {
  const router = useRouter();
  const path = `/documents/${initial.id}/suggestions`;
  const [hasDraft, setHasDraft] = useState(false);
  const [sending, setSending] = useState(false);
  const [wasSent, setWasSent] = useState(false);
  const [isOutdated, setIsOutdated] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [listError, setListError] = useState(null);

  const editor = useDocumentEditor({
    content: initial.content,
    editable: true,
    onChange: () => {
      setHasDraft(true);
      setWasSent(false);
    },
  });
  const { copied, copyText } = useCopyText(editor);

  useEffect(() => {
    api(path)
      .then(setSuggestions)
      .catch((error) => setListError(error.message));
  }, [path]);

  useEffect(() => {
    if (!hasDraft) return;
    const warnBeforeClosing = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warnBeforeClosing);
    return () => window.removeEventListener("beforeunload", warnBeforeClosing);
  }, [hasDraft]);

  const canLeave = () => !hasDraft || window.confirm(LEAVE_WARNING);

  async function send(note) {
    try {
      const created = await api(path, {
        method: "POST",
        json: {
          content: editor.getJSON(),
          base_version: initial.version,
          note,
        },
      });
      setSuggestions((current) => [created, ...current]);
      editor
        .chain()
        .setContent(initial.content, { emitUpdate: false })
        .setTextSelection(0)
        .run();
      setHasDraft(false);
      setWasSent(true);
      setSending(false);
    } catch (error) {
      if (error.status !== 409) throw error;
      setIsOutdated(true);
      setSending(false);
    }
  }

  return (
    <div className="min-h-screen">
      <DocumentHeader
        canLeave={canLeave}
        title={
          <DocumentTitle initialTitle={initial.title} canEdit={false} />
        }
        actions={
          <>
            <span className="max-sm:hidden">
              <RoleBadge role={initial.role} />
            </span>
            <button
              className="button button-primary"
              onClick={() => setSending(true)}
              disabled={!hasDraft || isOutdated}
            >
              <Send size={16} />
              <span className="max-sm:sr-only">Send suggestion</span>
            </button>
          </>
        }
        toolbar={editor ? <EditorToolbar editor={editor} /> : <span />}
      />

      <main className="mx-auto max-w-[816px] space-y-4 px-3 py-6 sm:py-10">
        {isOutdated ? (
          <ConflictNotice
            explanation="Your suggestion was based on an older version, so it was not sent."
            copied={copied}
            onCopy={copyText}
            onReload={onReload}
          />
        ) : wasSent ? (
          <p
            role="status"
            className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950"
          >
            Sent to {initial.owner.name}. The document stays the same until your
            suggestion is accepted.
          </p>
        ) : (
          <p className="text-sm text-muted">
            Shared by {initial.owner.name}. Edit the text below, then send your
            changes for approval. The document itself will not change yet.
          </p>
        )}

        <div className="page document-text">
          <EditorContent editor={editor} />
        </div>

        {listError && <Notice>{listError}</Notice>}
        {suggestions.length > 0 && (
          <section aria-label="Your suggestions" className="pt-4">
            <h2 className="mb-3 text-sm font-semibold text-muted">
              Your suggestions
            </h2>
            <SuggestionList
              suggestions={suggestions}
              onOpen={(suggestion) => {
                if (canLeave()) router.push(`${path}/${suggestion.id}`);
              }}
            />
          </section>
        )}
      </main>

      {sending && (
        <SendDialog
          ownerName={initial.owner.name}
          onSend={send}
          onClose={() => setSending(false)}
        />
      )}
    </div>
  );
}

function SendDialog({ ownerName, onSend, onClose }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSend(note);
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <Dialog title={`Send to ${ownerName}`} onClose={onClose}>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <label className="block text-sm font-medium">
          What did you change, and why? (optional)
          <textarea
            value={note}
            maxLength={500}
            rows={3}
            data-autofocus
            onChange={(event) => setNote(event.target.value)}
            className="mt-2 w-full rounded-lg border border-line p-3 font-normal"
          />
        </label>
        {error && <Notice>{error}</Notice>}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            className="button button-secondary"
            onClick={onClose}
          >
            Cancel
          </button>
          <button className="button button-primary" disabled={busy}>
            {busy ? "Sending..." : "Send suggestion"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
