"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { api } from "@/lib/api";
import { DeleteDialog, RenameDialog } from "@/components/DocumentDialogs";
import DocumentIcon from "@/components/DocumentIcon";
import DocumentSection from "@/components/DocumentSection";
import Notice from "@/components/Notice";
import StartCard from "@/components/StartCard";
import UploadCard from "@/components/UploadCard";
import UserMenu from "@/components/UserMenu";

const NO_MATCH = "No title matches your search.";

export default function DocumentsPage() {
  const router = useRouter();
  const [documents, setDocuments] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [dialog, setDialog] = useState(null); // { type, document }

  const load = useCallback(() => {
    api("/documents")
      .then((list) => {
        setDocuments(list);
        setLoadError(null);
      })
      .catch((error) => setLoadError(error.message));
  }, []);

  // Reload when the user comes back, so newly shared documents show up.
  useEffect(() => {
    load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [load]);

  async function createDocument() {
    setCreating(true);
    setActionError(null);
    try {
      const created = await api("/documents", { method: "POST", json: {} });
      router.push(`/documents/${created.id}`);
    } catch (error) {
      setActionError(error.message);
      setCreating(false);
    }
  }

  const search = query.trim().toLowerCase();
  const matching = (items) =>
    items.filter((item) => item.title.toLowerCase().includes(search));

  const closeDialog = () => setDialog(null);
  const finishDialog = () => {
    closeDialog();
    load();
  };

  return (
    <div className="min-h-screen bg-surface">
      <header className="flex h-16 items-center gap-3 px-4">
        <h1 className="flex shrink-0 items-center gap-2 text-xl text-muted lg:w-56">
          <DocumentIcon size={34} />
          <span className="max-sm:sr-only">Ajaia Docs</span>
        </h1>
        <label className="relative mx-auto min-w-0 max-w-2xl flex-1">
          <span className="sr-only">Search by title</span>
          <Search
            size={20}
            className="absolute top-1/2 left-4 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by title"
            className="h-12 w-full rounded-full bg-toolbar pr-4 pl-12 placeholder:text-muted focus:bg-surface"
          />
        </label>
        <div className="flex shrink-0 justify-end lg:w-56">
          <UserMenu />
        </div>
      </header>

      <main>
        <section aria-label="Start a new document" className="bg-strip">
          <div className="mx-auto max-w-5xl px-4 pt-4 pb-8">
            <h2 className="mb-4">Start a new document</h2>
            <div className="flex items-start gap-5">
              <StartCard
                icon={Plus}
                label={creating ? "Creating..." : "Blank document"}
                hint="Start from an empty page"
                disabled={creating}
                onClick={createDocument}
              />
              <UploadCard onError={setActionError} />
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-5xl space-y-8 px-4 py-6">
          {actionError && <Notice>{actionError}</Notice>}
          {loadError && (
            <Notice action="Try again" onAction={load}>
              {loadError}
            </Notice>
          )}
          {!documents && !loadError && (
            <p role="status" className="text-muted">
              Loading documents...
            </p>
          )}
          {documents && (
            <>
              <DocumentSection
                title="My documents"
                documents={matching(documents.owned)}
                emptyText={
                  search
                    ? NO_MATCH
                    : "You have no documents yet. Start with a blank page or upload a file."
                }
                onRename={(document) => setDialog({ type: "rename", document })}
                onDelete={(document) => setDialog({ type: "delete", document })}
              />
              <DocumentSection
                title="Shared with me"
                documents={matching(documents.shared)}
                emptyText={
                  search ? NO_MATCH : "Nothing has been shared with you yet."
                }
                onRename={(document) => setDialog({ type: "rename", document })}
              />
            </>
          )}
        </div>
      </main>

      {dialog?.type === "rename" && (
        <RenameDialog
          document={dialog.document}
          onClose={closeDialog}
          onDone={finishDialog}
        />
      )}
      {dialog?.type === "delete" && (
        <DeleteDialog
          document={dialog.document}
          onClose={closeDialog}
          onDone={finishDialog}
        />
      )}
    </div>
  );
}
