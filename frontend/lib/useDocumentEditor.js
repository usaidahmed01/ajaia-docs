import { useState } from "react";
import { useEditor } from "@tiptap/react";
import { Placeholder } from "@tiptap/extensions";
import { documentExtensions } from "@/lib/editorExtensions";

/** The rich-text editor with our formatting, shared by every writing page. */
export function useDocumentEditor({ content, editable, onChange }) {
  return useEditor({
    extensions: [
      ...documentExtensions,
      Placeholder.configure({ placeholder: "Start writing..." }),
    ],
    content,
    editable,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        "aria-label": "Document content",
        ...(editable && { role: "textbox", "aria-multiline": "true" }),
      },
    },
    onUpdate: ({ editor }) => onChange(editor),
  });
}

/** Copy the editor's text, for when it cannot be saved. */
export function useCopyText(editor) {
  const [copied, setCopied] = useState(false);

  async function copyText() {
    try {
      await navigator.clipboard.writeText(editor.getText({ blockSeparator: "\n" }));
      setCopied(true);
    } catch {
      window.alert("Could not copy. Select the text and copy it by hand.");
    }
  }
  return { copied, copyText };
}
