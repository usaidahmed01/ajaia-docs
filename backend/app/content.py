"""Validation for the editor's JSON format.

Content is rebuilt from an allowlist, so anything the editor does not support
never reaches the database or another user's browser.
"""

import json
from typing import Any

MAX_CONTENT_BYTES = 1_000_000
MAX_DEPTH = 40

MARKS = {"bold", "italic", "underline"}
LISTS = {"bulletList", "orderedList"}
TEXT_BLOCKS = {"paragraph", "heading"}


class InvalidContent(ValueError):
    pass


def empty_document() -> dict[str, Any]:
    return {"type": "doc", "content": [{"type": "paragraph"}]}


def clean_document(value: Any) -> dict[str, Any]:
    """Return a safe copy of an editor document, or raise InvalidContent."""
    if not isinstance(value, dict) or value.get("type") != "doc":
        raise InvalidContent("The document content is not in the expected format.")

    blocks = [_clean_block(node, 1) for node in _children(value)]
    document = {"type": "doc", "content": blocks} if blocks else empty_document()

    if len(json.dumps(document, ensure_ascii=False).encode()) > MAX_CONTENT_BYTES:
        raise InvalidContent("This document is too large to save (limit: 1 MB).")
    return document


def _children(node: dict[str, Any]) -> list[Any]:
    children = node.get("content", [])
    if not isinstance(children, list):
        raise InvalidContent("The document content is not in the expected format.")
    return children


def _clean_block(node: Any, depth: int) -> dict[str, Any]:
    kind = node.get("type") if isinstance(node, dict) else None
    if depth > MAX_DEPTH:
        raise InvalidContent("The document has too many nested lists.")

    if kind in TEXT_BLOCKS:
        block: dict[str, Any] = {"type": kind}
        if kind == "heading":
            level = _attribute(node, "level")
            if type(level) is not int or level not in (1, 2, 3):
                raise InvalidContent("Only heading levels 1 to 3 are supported.")
            block["attrs"] = {"level": level}
        inline = [_clean_inline(child) for child in _children(node)]
        inline = [child for child in inline if child is not None]
        if inline:
            block["content"] = inline
        return block

    if kind in LISTS:
        items = [_clean_list_item(child, depth + 1) for child in _children(node)]
        if not items:
            raise InvalidContent("A list must have at least one item.")
        block = {"type": kind, "content": items}
        if kind == "orderedList":
            start = _attribute(node, "start")
            is_valid = type(start) is int and 0 <= start <= 1_000_000
            block["attrs"] = {"start": start if is_valid else 1}
        return block

    raise InvalidContent(f"Unsupported content: {str(kind)[:50]}.")


def _clean_list_item(node: Any, depth: int) -> dict[str, Any]:
    if not isinstance(node, dict) or node.get("type") != "listItem":
        raise InvalidContent("A list can only contain list items.")
    blocks = [_clean_block(child, depth + 1) for child in _children(node)]
    # The editor requires every list item to start with a paragraph.
    if not blocks or blocks[0]["type"] != "paragraph":
        blocks.insert(0, {"type": "paragraph"})
    return {"type": "listItem", "content": blocks}


def _clean_inline(node: Any) -> dict[str, Any] | None:
    kind = node.get("type") if isinstance(node, dict) else None
    if kind == "hardBreak":
        return {"type": "hardBreak"}
    if kind != "text" or not isinstance(node.get("text"), str):
        raise InvalidContent(f"Unsupported content: {str(kind)[:50]}.")

    # Postgres cannot store null characters or broken Unicode.
    text = node["text"].replace("\x00", "").encode("utf-8", "ignore").decode()
    if not text:
        return None

    marks = node.get("marks") or []
    if not isinstance(marks, list):
        raise InvalidContent("The document content is not in the expected format.")
    names = {mark.get("type") for mark in marks if isinstance(mark, dict)}
    kept = [{"type": name} for name in sorted(MARKS & names)]
    return {"type": "text", "text": text, **({"marks": kept} if kept else {})}


def _attribute(node: dict[str, Any], name: str) -> Any:
    attributes = node.get("attrs")
    return attributes.get(name) if isinstance(attributes, dict) else None
