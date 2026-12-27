"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Plus, Search, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { formatTime } from "@/lib/format";
import Avatar from "@/components/Avatar";
import Dialog from "@/components/Dialog";
import Notice from "@/components/Notice";
import RoleBadge from "@/components/RoleBadge";
import UploadButton, { UPLOAD_HINT } from "@/components/UploadButton";
import UserMenu from "@/components/UserMenu";

export default function DocumentsPage() {
  const router = useRouter();
  const [documents, setDocuments] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState(null);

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

  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
          <span className="flex items-center gap-2 font-semibold">
            <FileText className="text-accent" size={22} /> Ajaia Docs
          </span>
          <UserMenu />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="mr-auto text-2xl font-semibold tracking-tight">
            Documents
          </h1>
          <label className="relative w-full sm:w-64">
            <span className="sr-only">Search by title</span>
            <Search
              size={16}
              className="absolute top-1/2 left-3 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by title"
              className="h-10 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-sm"
            />
          </label>
          <UploadButton onError={setActionError} />
          <button
            className="button button-primary"
            onClick={createDocument}
            disabled={creating}
          >
            <Plus size={18} /> {creating ? "Creating..." : "New document"}
          </button>
        </div>
        <p className="mt-3 text-sm text-muted sm:text-right">{UPLOAD_HINT}</p>

        <div className="mt-8 space-y-8">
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
            <DocumentSection
              title="My documents"
              documents={matching(documents.owned)}
              emptyText={
                search
                  ? "No title matches your search."
                  : "You have no documents yet. Create one or upload a file."
              }
              onDelete={setToDelete}
            />
          )}
          {documents && (
            <DocumentSection
              title="Shared with me"
              documents={matching(documents.shared)}
              emptyText={
                search
                  ? "No title matches your search."
                  : "Nothing has been shared with you yet."
              }
            />
          )}
        </div>
      </main>

      {toDelete && (
        <DeleteDialog
          document={toDelete}
          onClose={() => setToDelete(null)}
          onDeleted={() => {
            setToDelete(null);
            load();
          }}
        />
      )}
    </>
  );
}

function DocumentSection({ title, documents, emptyText, onDelete }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-3 text-sm font-semibold text-muted">{title}</h2>
      {documents.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#b4bdcb] px-5 py-10 text-center text-muted">
          {emptyText}
        </p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {documents.map((item) => (
            <li
              key={item.id}
              className="flex items-center pr-2 hover:bg-accent-soft/40"
            >
              <Link
                href={`/documents/${item.id}`}
                className="flex min-w-0 flex-1 items-center gap-4 px-5 py-4 -outline-offset-2"
              >
                <FileText size={20} className="shrink-0 text-accent" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">
                    {item.title}
                  </span>
                  {item.role !== "owner" && (
                    <span className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                      <Avatar name={item.owner.name} size="size-5 text-[9px]" />
                      <span className="truncate">{item.owner.name}</span>
                    </span>
                  )}
                </span>
                {item.role !== "owner" && <RoleBadge role={item.role} />}
                {item.pending_suggestions > 0 && (
                  <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900">
                    {item.pending_suggestions} to review
                  </span>
                )}
                <span className="hidden shrink-0 text-sm text-muted sm:inline">
                  {formatTime(item.updated_at)}
                </span>
              </Link>
              {onDelete && (
                <button
                  className="icon-button"
                  aria-label={`Delete ${item.title}`}
                  title="Delete"
                  onClick={() => onDelete(item)}
                >
                  <Trash2 size={18} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DeleteDialog({ document, onClose, onDeleted }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function remove() {
    setBusy(true);
    try {
      await api(`/documents/${document.id}`, { method: "DELETE" });
      onDeleted();
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <Dialog title="Delete this document?" onClose={onClose}>
      <p className="mt-2 text-muted">
        <strong className="font-medium break-words text-ink">
          {document.title}
        </strong>{" "}
        will be deleted permanently.
      </p>
      {error && (
        <div className="mt-4">
          <Notice>{error}</Notice>
        </div>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <button className="button button-secondary" onClick={onClose}>
          Cancel
        </button>
        <button
          className="button button-danger"
          onClick={remove}
          disabled={busy}
        >
          {busy ? "Deleting..." : "Delete"}
        </button>
      </div>
    </Dialog>
  );
}
