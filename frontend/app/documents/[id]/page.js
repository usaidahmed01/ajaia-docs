"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import DocumentEditor from "@/components/DocumentEditor";
import Notice from "@/components/Notice";

export default function DocumentPage() {
  const { id } = useParams();
  const [loaded, setLoaded] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    api(`/documents/${encodeURIComponent(id)}`)
      .then((document) => {
        // A new key gives the editor a clean start with the loaded content.
        setLoaded({ document, key: crypto.randomUUID() });
        setError(null);
      })
      .catch(setError);
  }, [id]);

  useEffect(load, [load]);

  if (error) {
    const unavailable = error.status === 404 || error.status === 422;
    return (
      <main className="mx-auto max-w-xl space-y-5 px-5 py-16">
        <Notice action={unavailable ? null : "Try again"} onAction={load}>
          {unavailable
            ? "This document does not exist, or you do not have access to it."
            : error.message}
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
        Opening document...
      </p>
    );
  }
  return (
    <DocumentEditor
      key={loaded.key}
      document={loaded.document}
      onReload={load}
    />
  );
}
