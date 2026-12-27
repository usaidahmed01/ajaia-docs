"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check } from "lucide-react";

const GAP = 4;
const ROOM_NEEDED = 260;

/**
 * A dropdown menu. It uses the browser's popover layer, so it is never cut off
 * inside dialogs, and closes on Escape or a click outside.
 *
 * Each item: { label, description?, icon?, selected?, danger?, className?,
 * separator?, onSelect }. Pass `selected` to show a check mark.
 */
export default function Menu({
  label,
  title,
  items,
  children,
  header,
  className = "",
  align = "start",
  disabled,
}) {
  const id = useId();
  const button = useRef(null);
  const popup = useRef(null);
  const [isOpen, setIsOpen] = useState(false);

  // The menu does not move with the page, so close it when the page scrolls.
  useEffect(() => {
    if (!isOpen) return;
    const close = () => popup.current?.hidePopover();
    const closeOnScroll = (event) => {
      if (event.target !== popup.current) close();
    };
    window.addEventListener("scroll", closeOnScroll, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", closeOnScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [isOpen]);

  function place(event) {
    if (event.newState !== "open") return;
    const trigger = button.current.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    const openUp =
      clientHeight - trigger.bottom < ROOM_NEEDED && trigger.top > ROOM_NEEDED;
    Object.assign(popup.current.style, {
      left: align === "start" ? `${trigger.left}px` : "auto",
      right: align === "end" ? `${clientWidth - trigger.right}px` : "auto",
      top: openUp ? "auto" : `${trigger.bottom + GAP}px`,
      bottom: openUp ? `${clientHeight - trigger.top + GAP}px` : "auto",
    });
  }

  function handleToggle(event) {
    const opened = event.newState === "open";
    setIsOpen(opened);
    if (!opened) return;
    const target =
      popup.current.querySelector('[aria-checked="true"]') ??
      popup.current.querySelector("[role^=menuitem]");
    target?.focus();
  }

  function handleKeys(event) {
    const options = [...popup.current.querySelectorAll("[role^=menuitem]")];
    const index = options.indexOf(document.activeElement);
    const next = {
      ArrowDown: options[(index + 1) % options.length],
      ArrowUp: options[(index - 1 + options.length) % options.length],
      Home: options[0],
      End: options.at(-1),
    }[event.key];

    if (next) {
      event.preventDefault();
      next.focus();
    } else if (event.key === "Tab") {
      popup.current.hidePopover();
    }
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        popoverTarget={id}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        title={title}
        disabled={disabled}
        className={className}
      >
        {children}
      </button>
      <div
        ref={popup}
        id={id}
        popover="auto"
        role="menu"
        aria-label={label}
        onBeforeToggle={place}
        onToggle={handleToggle}
        onKeyDown={handleKeys}
        className="menu"
      >
        {header}
        {items.map((item) => (
          <MenuItem
            key={item.label}
            item={item}
            onSelect={() => {
              popup.current.hidePopover();
              item.onSelect();
            }}
          />
        ))}
      </div>
    </>
  );
}

function MenuItem({ item, onSelect }) {
  const { label, description, icon: Icon, selected, danger, separator } = item;
  const isChoice = selected !== undefined;

  return (
    <>
      {separator && <div role="separator" className="my-1.5 h-px bg-line" />}
      <button
        type="button"
        role={isChoice ? "menuitemradio" : "menuitem"}
        aria-checked={isChoice ? selected : undefined}
        tabIndex={-1}
        onClick={onSelect}
        className={`flex w-full items-start gap-3 px-3 py-2 text-left text-sm hover:bg-hover focus:bg-hover focus:outline-none ${
          danger ? "text-red-700" : ""
        }`}
      >
        {isChoice && (
          <Check
            size={18}
            className={`mt-0.5 shrink-0 ${selected ? "" : "invisible"}`}
          />
        )}
        {Icon && <Icon size={18} className="mt-0.5 shrink-0" />}
        <span className="min-w-0">
          <span className={`block ${item.className ?? ""}`}>{label}</span>
          {description && (
            <span className="block text-xs text-muted">{description}</span>
          )}
        </span>
      </button>
    </>
  );
}
