"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { api } from "@/lib/api";
import Dialog from "@/components/Dialog";
import StartCard from "@/components/StartCard";

const FILE_TYPES = [".txt", ".md", ".docx"];
const MAX_BYTES = 2 * 1024 * 1024;

/** Quick checks before sending. The server checks everything again. */
function findProblem(file) {
  const name = file.name.toLowerCase();
  if (!FILE_TYPES.some((type) => name.endsWith(type))) {
    return "This file type is not supported. Use .txt, .md or .docx.";
  }
  if (file.size > MAX_BYTES) return "This file is too large. The limit is 2 MB.";
  return null;
}

export default function UploadCard({ onError }) {
  const router = useRouter();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [imported, setImported] = useState(null);

  const open = (document) => router.push(`/documents/${document.id}`);

  async function upload(event) {
    const [file] = event.target.files;
    event.target.value = ""; // Lets the same file be picked again.
    if (!file) return;

    const problem = findProblem(file);
    onError(problem);
    if (problem) return;

    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const result = await api("/documents/import", { method: "POST", body });
      if (result.skipped.length > 0) {
        setImported(result);
        setBusy(false);
      } else {
        open(result.document);
      }
    } catch (error) {
      onError(error.message);
      setBusy(false);
    }
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept={FILE_TYPES.join(",")}
        onChange={upload}
        aria-label="File to upload"
        className="hidden"
      />
      <StartCard
        icon={Upload}
        label={busy ? "Uploading..." : "Upload a file"}
        hint=".txt, .md, .docx (2 MB)"
        disabled={busy}
        onClick={() => input.current.click()}
      />

      {imported && (
        <Dialog
          title="Your file was imported"
          onClose={() => open(imported.document)}
        >
          <p className="mt-2 text-muted">
            The text is ready to edit. These parts could not be kept:
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-5">
            {imported.skipped.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div className="mt-6 flex justify-end">
            <button
              className="button button-primary"
              onClick={() => open(imported.document)}
            >
              Open document
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
