"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import Dialog from "@/components/Dialog";
import Notice from "@/components/Notice";

/** Runs one request and keeps the dialog open if it fails. */
function useRequest(onDone) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function send(path, options) {
    setBusy(true);
    setError(null);
    try {
      await api(path, options);
      onDone();
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }
  return { busy, error, send };
}

export function RenameDialog({ document, onClose, onDone }) {
  const [title, setTitle] = useState(document.title);
  const { busy, error, send } = useRequest(onDone);

  function submit(event) {
    event.preventDefault();
    send(`/documents/${document.id}`, { method: "PATCH", json: { title } });
  }

  return (
    <Dialog title="Rename" onClose={onClose}>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <input
          aria-label="Document title"
          data-autofocus
          value={title}
          maxLength={200}
          onChange={(event) => setTitle(event.target.value)}
          onFocus={(event) => event.target.select()}
          className="h-11 w-full rounded border border-[#747b86] px-3"
        />
        {error && <Notice>{error}</Notice>}
        <div className="flex justify-end gap-3">
          <button type="button" className="button button-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="button button-primary" disabled={busy}>
            {busy ? "Saving..." : "Rename"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function DeleteDialog({ document, onClose, onDone }) {
  const { busy, error, send } = useRequest(onDone);

  return (
    <Dialog title="Delete this document?" onClose={onClose}>
      <p className="mt-2 text-muted">
        <strong className="font-medium break-words text-ink">
          {document.title}
        </strong>{" "}
        will be deleted permanently for everyone with access.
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
          disabled={busy}
          onClick={() => send(`/documents/${document.id}`, { method: "DELETE" })}
        >
          {busy ? "Deleting..." : "Delete"}
        </button>
      </div>
    </Dialog>
  );
}
