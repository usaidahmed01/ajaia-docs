"use client";

import { useEditorState } from "@tiptap/react";
import {
  Bold,
  ChevronDown,
  Italic,
  List,
  ListOrdered,
  Redo2,
  Underline,
  Undo2,
} from "lucide-react";
import Menu from "@/components/Menu";
import RoleBadge from "@/components/RoleBadge";

const TEXT_STYLES = [
  { level: 0, label: "Normal text", className: "font-page text-[15px]" },
  { level: 1, label: "Heading 1", className: "font-page text-2xl" },
  { level: 2, label: "Heading 2", className: "font-page text-xl" },
  { level: 3, label: "Heading 3", className: "font-page text-lg text-[#434343]" },
];

/** `role` sets the mode shown on the right: "Editing" or "Suggesting". */
export default function EditorToolbar({ editor, role }) {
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

  function setTextStyle(level) {
    const chain = editor.chain().focus();
    if (level) chain.setHeading({ level }).run();
    else chain.setParagraph().run();
  }

  return (
    <>
      <div
        role="toolbar"
        aria-label="Formatting"
        className="flex min-w-0 flex-1 [scrollbar-width:none] items-center gap-0.5 overflow-x-auto"
      >
        <Tool label="Undo" keys="Ctrl+Z" icon={Undo2} disabled={!state.canUndo} onClick={run("undo")} />
        <Tool label="Redo" keys="Ctrl+Y" icon={Redo2} disabled={!state.canRedo} onClick={run("redo")} />
        <Divider />
        <Menu
          label="Text style"
          title="Text style"
          className="flex h-8 w-32 shrink-0 items-center justify-between rounded px-2 text-sm font-medium hover:bg-[#d8e0ec]"
          items={TEXT_STYLES.map(({ level, label, className }) => ({
            label,
            className,
            selected: state.heading === level,
            onSelect: () => setTextStyle(level),
          }))}
        >
          {TEXT_STYLES[state.heading].label} <ChevronDown size={16} />
        </Menu>
        <Divider />
        <Tool label="Bold" keys="Ctrl+B" icon={Bold} active={state.bold} onClick={run("toggleBold")} />
        <Tool label="Italic" keys="Ctrl+I" icon={Italic} active={state.italic} onClick={run("toggleItalic")} />
        <Tool label="Underline" keys="Ctrl+U" icon={Underline} active={state.underline} onClick={run("toggleUnderline")} />
        <Divider />
        <Tool label="Bulleted list" keys="Ctrl+Shift+8" icon={List} active={state.bulletList} onClick={run("toggleBulletList")} />
        <Tool label="Numbered list" keys="Ctrl+Shift+7" icon={ListOrdered} active={state.orderedList} onClick={run("toggleOrderedList")} />
      </div>
      <span className="ml-2 max-sm:hidden">
        <RoleBadge role={role} asMode />
      </span>
    </>
  );
}

function Divider() {
  return <span aria-hidden="true" className="mx-1.5 h-5 w-px shrink-0 bg-[#c0c8d4]" />;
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
      className={`inline-flex size-8 shrink-0 items-center justify-center rounded transition-colors disabled:opacity-35 ${
        active ? "bg-accent-soft text-[#062e6f]" : "enabled:hover:bg-[#d8e0ec]"
      }`}
    >
      <Icon size={17} />
    </button>
  );
}
