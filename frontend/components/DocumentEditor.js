"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EditorContent, useEditor } from "@tiptap/react";
import { Placeholder } from "@tiptap/extensions";
import { ArrowLeft, Users } from "lucide-react";
import { api } from "@/lib/api";
import { createAutosave } from "@/lib/autosave";
import { documentExtensions } from "@/lib/editorExtensions";
import DocumentTitle from "@/components/DocumentTitle";
import EditorToolbar from "@/components/EditorToolbar";
import Notice from "@/components/Notice";
import RoleBadge from "@/components/RoleBadge";
import SaveStatus from "@/components/SaveStatus";
import ShareDialog from "@/components/ShareDialog";
import UserMenu from "@/components/UserMenu";

const LEAVE_WARNING =
  "Your latest changes are not saved. Leave and lose them?";

export default function DocumentEditor({ document: initial, onReload }) {
  const router = useRouter();
  const [saving, setSaving] = useState({ status: "saved" });
  const [titleError, setTitleError] = useState(null);
  const [copied, setCopied] = useState(false);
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

  const editor = useEditor({
    extensions: [
      ...documentExtensions,
      Placeholder.configure({ placeholder: "Start writing..." }),
    ],
    content: initial.content,
    editable: canEdit,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        "aria-label": "Document content",
        ...(canEdit && { role: "textbox", "aria-multiline": "true" }),
      },
    },
    onUpdate: ({ editor }) => autosave.changed(() => editor.getJSON()),
  });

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

  async function goToDocuments(event) {
    event.preventDefault();
    if (await canLeave()) router.push("/documents");
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(editor.getText({ blockSeparator: "\n" }));
      setCopied(true);
    } catch {
      window.alert("Could not copy. Select the text and copy it by hand.");
    }
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-surface">
        <div className="flex h-16 items-center gap-2 px-3">
          <Link
            href="/documents"
            onClick={goToDocuments}
            className="icon-button"
            aria-label="Back to documents"
            title="Back to documents"
          >
            <ArrowLeft size={20} />
          </Link>
          <div className="min-w-0 max-w-xl flex-1">
            <DocumentTitle
              documentId={initial.id}
              initialTitle={initial.title}
              canEdit={canEdit}
              onError={setTitleError}
            />
          </div>
          {canEdit && <SaveStatus status={saving.status} />}
          <div className="ml-auto flex items-center gap-2">
            {isOwner ? (
              <button
                className="button button-primary max-sm:w-10 max-sm:px-0"
                aria-label="Share"
                onClick={() => setSharing(true)}
              >
                <Users size={18} />
                <span className="hidden sm:inline">Share</span>
              </button>
            ) : (
              <RoleBadge role={initial.role} />
            )}
            <UserMenu beforeSignOut={canLeave} />
          </div>
        </div>
        {canEdit && (
          <div className="flex min-h-12 justify-center border-t border-line">
            {editor && <EditorToolbar editor={editor} />}
          </div>
        )}
      </header>

      <main className="mx-auto max-w-[816px] space-y-4 px-3 py-6 sm:py-10">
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
          <div
            role="alert"
            className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
          >
            <p className="font-semibold">
              This document was changed somewhere else
            </p>
            <p className="mt-1">
              Saving has stopped so that nobody&apos;s work is overwritten. Copy
              your text first, then load the latest version.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="button button-secondary" onClick={copyText}>
                {copied ? "Copied" : "Copy my text"}
              </button>
              <button className="button button-secondary" onClick={onReload}>
                Load latest version
              </button>
            </div>
          </div>
        )}
        <div className="document-text rounded-sm border border-line bg-surface px-6 py-10 shadow-sm sm:px-20 sm:py-20">
          <EditorContent editor={editor} />
        </div>
      </main>

      {sharing && (
        <ShareDialog document={initial} onClose={() => setSharing(false)} />
      )}
    </div>
  );
}
