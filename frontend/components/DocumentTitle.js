"use client";

import { useState } from "react";
import { api } from "@/lib/api";

export default function DocumentTitle({
  documentId,
  initialTitle,
  canEdit,
  onError,
}) {
  const [saved, setSaved] = useState(initialTitle);
  const [draft, setDraft] = useState(initialTitle);

  async function rename() {
    if (draft.trim() === saved) {
      setDraft(saved);
      return;
    }
    try {
      const { title } = await api(`/documents/${documentId}`, {
        method: "PATCH",
        json: { title: draft },
      });
      setSaved(title);
      setDraft(title);
      onError(null);
    } catch (error) {
      setDraft(saved);
      onError(`The title was not changed. ${error.message}`);
    }
  }

  if (!canEdit) {
    return (
      <>
        <title>{`${saved} - Ajaia Docs`}</title>
        <h1 className="truncate px-2 text-lg font-semibold">{saved}</h1>
      </>
    );
  }

  return (
    <>
      <title>{`${saved} - Ajaia Docs`}</title>
      <input
        aria-label="Document title"
        value={draft}
        maxLength={200}
        onChange={(event) => setDraft(event.target.value)}
        onFocus={(event) => event.target.select()}
        onBlur={rename}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
        className="h-10 w-full min-w-0 truncate rounded-lg px-2 text-lg font-semibold hover:bg-canvas"
      />
    </>
  );
}
