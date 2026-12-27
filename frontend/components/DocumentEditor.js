"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { EditorContent } from "@tiptap/react";
import { Users } from "lucide-react";
import { api } from "@/lib/api";
import { createAutosave } from "@/lib/autosave";
import { useCopyText, useDocumentEditor } from "@/lib/useDocumentEditor";
import ConflictNotice from "@/components/ConflictNotice";
import DocumentHeader from "@/components/DocumentHeader";
import DocumentTitle from "@/components/DocumentTitle";
import EditorToolbar from "@/components/EditorToolbar";
import Notice from "@/components/Notice";
import RoleBadge from "@/components/RoleBadge";
import SaveStatus from "@/components/SaveStatus";
import ShareDialog from "@/components/ShareDialog";
import SuggestionsButton from "@/components/SuggestionsButton";

const LEAVE_WARNING =
  "Your latest changes are not saved. Leave and lose them?";

/** The page for owners, editors and viewers. Suggesters use SuggestionEditor. */
export default function DocumentEditor({ document: initial, onReload }) {
  const router = useRouter();
  const [saving, setSaving] = useState({ status: "saved" });
  const [titleError, setTitleError] = useState(null);
  const [sharing, setSharing] = useState(false);

  const isOwner = initial.role === "owner";
  const canEdit = isOwner || initial.role === "editor";

  const [autosave] = useState(() =>
    createAutosave({
      version: initial.version,
      save: (content, version) =>
        api(`/documents/${initial.id}/content`, {
          method: "PUT",
          json: { content, base_version: version },
        }),
      onStatus: (status, message) => setSaving({ status, message }),
    }),
  );

  const editor = useDocumentEditor({
    content: initial.content,
    editable: canEdit,
    onChange: (editor) => autosave.changed(() => editor.getJSON()),
  });
  const { copied, copyText } = useCopyText(editor);

  // Do not lose the last words when the tab is hidden, closed or left.
  useEffect(() => {
    const saveWhenHidden = () => {
      if (window.document.hidden && autosave.hasUnsavedChanges()) autosave.flush();
    };
    const warnBeforeClosing = (event) => {
      if (autosave.hasUnsavedChanges()) event.preventDefault();
    };
    window.document.addEventListener("visibilitychange", saveWhenHidden);
    window.addEventListener("beforeunload", warnBeforeClosing);
    return () => {
      window.document.removeEventListener("visibilitychange", saveWhenHidden);
      window.removeEventListener("beforeunload", warnBeforeClosing);
      if (autosave.hasUnsavedChanges()) autosave.flush();
    };
  }, [autosave]);

  async function canLeave() {
    return (await autosave.flush()) || window.confirm(LEAVE_WARNING);
  }

  async function openSuggestion(suggestion) {
    if (await canLeave()) {
      router.push(`/documents/${initial.id}/suggestions/${suggestion.id}`);
    }
  }

  return (
    <div className="min-h-screen">
      <DocumentHeader
        canLeave={canLeave}
        title={
          <DocumentTitle
            documentId={initial.id}
            initialTitle={initial.title}
            canEdit={canEdit}
            onError={setTitleError}
          />
        }
        status={canEdit && <SaveStatus status={saving.status} />}
        actions={
          <>
            {canEdit && (
              <SuggestionsButton
                documentId={initial.id}
                initialCount={initial.pending_suggestions}
                onOpen={openSuggestion}
              />
            )}
            {isOwner ? (
              <button
                className="button button-soft max-sm:w-10 max-sm:px-0"
                aria-label="Share"
                onClick={() => setSharing(true)}
              >
                <Users size={18} />
                <span className="hidden sm:inline">Share</span>
              </button>
            ) : (
              !canEdit && <RoleBadge role={initial.role} asMode />
            )}
          </>
        }
        toolbar={
          canEdit &&
          (editor ? <EditorToolbar editor={editor} role="editor" /> : <span />)
        }
      />

      <main className="mx-auto max-w-[840px] space-y-4 px-3 py-3">
        {!isOwner && (
          <p className="text-sm text-muted">
            Shared by {initial.owner.name}
            {!canEdit && ". You can read this document but not change it."}
          </p>
        )}
        {titleError && <Notice>{titleError}</Notice>}
        {saving.status === "error" && (
          <Notice action="Try again" onAction={autosave.flush}>
            {saving.message} Your text is still here.{" "}
            <button className="font-semibold underline" onClick={copyText}>
              {copied ? "Copied" : "Copy my text"}
            </button>
          </Notice>
        )}
        {saving.status === "conflict" && (
          <ConflictNotice
            explanation="Saving has stopped so that nobody's work is overwritten."
            copied={copied}
            onCopy={copyText}
            onReload={onReload}
          />
        )}
        <div className="page document-text">
          <EditorContent editor={editor} />
        </div>
      </main>

      {sharing && (
        <ShareDialog document={initial} onClose={() => setSharing(false)} />
      )}
    </div>
  );
}
