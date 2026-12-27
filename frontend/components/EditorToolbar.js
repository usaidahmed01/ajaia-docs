"use client";

import { useEditorState } from "@tiptap/react";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Redo2,
  Underline,
  Undo2,
} from "lucide-react";

export default function EditorToolbar({ editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      underline: editor.isActive("underline"),
      bulletList: editor.isActive("bulletList"),
      orderedList: editor.isActive("orderedList"),
      heading: editor.getAttributes("heading").level ?? 0,
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    }),
  });

  const run = (command) => () => editor.chain().focus()[command]().run();

  function setTextStyle(event) {
    const level = Number(event.target.value);
    const chain = editor.chain().focus();
    if (level) chain.setHeading({ level }).run();
    else chain.setParagraph().run();
  }

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="flex items-center gap-1 overflow-x-auto px-3 py-1.5"
    >
      <Tool label="Undo" keys="Ctrl+Z" icon={Undo2} disabled={!state.canUndo} onClick={run("undo")} />
      <Tool label="Redo" keys="Ctrl+Y" icon={Redo2} disabled={!state.canRedo} onClick={run("redo")} />
      <Divider />
      <select
        aria-label="Text style"
        value={state.heading}
        onChange={setTextStyle}
        className="h-9 shrink-0 rounded-lg bg-transparent px-2 text-sm font-medium hover:bg-canvas"
      >
        <option value={0}>Normal text</option>
        <option value={1}>Heading 1</option>
        <option value={2}>Heading 2</option>
        <option value={3}>Heading 3</option>
      </select>
      <Divider />
      <Tool label="Bold" keys="Ctrl+B" icon={Bold} active={state.bold} onClick={run("toggleBold")} />
      <Tool label="Italic" keys="Ctrl+I" icon={Italic} active={state.italic} onClick={run("toggleItalic")} />
      <Tool label="Underline" keys="Ctrl+U" icon={Underline} active={state.underline} onClick={run("toggleUnderline")} />
      <Divider />
      <Tool label="Bulleted list" keys="Ctrl+Shift+8" icon={List} active={state.bulletList} onClick={run("toggleBulletList")} />
      <Tool label="Numbered list" keys="Ctrl+Shift+7" icon={ListOrdered} active={state.orderedList} onClick={run("toggleOrderedList")} />
    </div>
  );
}

function Divider() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-line" />;
}

function Tool({ label, keys, icon: Icon, active, disabled, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={`${label} (${keys})`}
      aria-pressed={active}
      disabled={disabled}
      // Keep the text selection while the button is clicked.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`inline-flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors disabled:opacity-35 ${
        active ? "bg-accent-soft text-accent-strong" : "hover:bg-canvas"
      }`}
    >
      <Icon size={18} />
    </button>
  );
}
