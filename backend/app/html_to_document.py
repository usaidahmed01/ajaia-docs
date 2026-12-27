"""Turn simple HTML into the editor's JSON format.

Markdown and Word files are both converted to HTML first, so this is the one
place that decides what formatting survives an import.
"""

from html.parser import HTMLParser
from typing import Any

MARKS = {
    "strong": "bold",
    "b": "bold",
    "em": "italic",
    "i": "italic",
    "u": "underline",
}
HEADINGS = {"h1": 1, "h2": 2, "h3": 3, "h4": 3, "h5": 3, "h6": 3}

# Things we cannot keep, and how to describe them to the user.
SKIPPED = {
    "img": "images",
    "table": "table layout",
    "blockquote": "quote styling",
    "pre": "code styling",
    "code": "code styling",
    "s": "strikethrough",
    "hr": "divider lines",
}


def convert_html(html: str) -> tuple[dict[str, Any], list[str]]:
    """Return the document and a list of what was left out."""
    converter = _Converter()
    converter.feed(html)
    converter.close()
    converter.end_text_block()
    document = {"type": "doc", "content": converter.document_blocks}
    return document, sorted(converter.skipped)


class _Converter(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.document_blocks: list[dict[str, Any]] = []
        # Where new blocks go: the document, or the innermost list item.
        self.containers = [self.document_blocks]
        self.lists: list[dict[str, Any]] = []
        self.text_block: dict[str, Any] | None = None
        self.marks: list[str] = []
        self.table_depth = 0
        self.in_code_block = False
        self.skipped: set[str] = set()

    def start_text_block(self, kind: str, **attrs: Any) -> None:
        self.end_text_block()
        self.text_block = {"type": kind, "content": []}
        if attrs:
            self.text_block["attrs"] = attrs

    def end_text_block(self) -> None:
        if self.text_block:
            content = self.text_block["content"]
            # Drop the space left by line breaks between HTML tags.
            while content and content[-1]["type"] == "text":
                content[-1]["text"] = content[-1]["text"].rstrip()
                if content[-1]["text"]:
                    break
                content.pop()
            if content:
                self.containers[-1].append(self.text_block)
        self.text_block = None

    def add_inline(self, node: dict[str, Any]) -> None:
        if self.text_block is None:
            self.start_text_block("paragraph")
        self.text_block["content"].append(node)

    def add_text(self, text: str) -> None:
        node: dict[str, Any] = {"type": "text", "text": text}
        if self.marks:
            node["marks"] = [{"type": mark} for mark in dict.fromkeys(self.marks)]
        self.add_inline(node)

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in SKIPPED:
            self.skipped.add(SKIPPED[tag])
        if tag == "a" and dict(attrs).get("href"):
            self.skipped.add("links (their text is kept)")

        if tag in MARKS:
            self.marks.append(MARKS[tag])
        elif tag == "br":
            self.add_inline({"type": "hardBreak"})
        elif tag == "table":
            self.end_text_block()
            self.table_depth += 1
        elif self.table_depth:
            # Each table row becomes one line: "First | Second | Third".
            if tag in ("td", "th") and self.text_block:
                self.add_text(" | ")
        elif tag in HEADINGS:
            self.start_text_block("heading", level=HEADINGS[tag])
        elif tag in ("p", "pre"):
            self.start_text_block("paragraph")
            self.in_code_block = tag == "pre"
        elif tag in ("ul", "ol"):
            self.end_text_block()
            new_list: dict[str, Any] = {"type": "bulletList", "content": []}
            if tag == "ol":
                start = dict(attrs).get("start") or "1"
                new_list["type"] = "orderedList"
                new_list["attrs"] = {"start": int(start) if start.isdecimal() else 1}
            self.lists.append(new_list)
        elif tag == "li" and self.lists:
            item: dict[str, Any] = {"type": "listItem", "content": []}
            self.lists[-1]["content"].append(item)
            self.containers.append(item["content"])

    def handle_endtag(self, tag: str) -> None:
        if tag in MARKS:
            if MARKS[tag] in self.marks:
                self.marks.remove(MARKS[tag])
        elif tag == "table":
            self.end_text_block()
            self.table_depth = max(0, self.table_depth - 1)
        elif self.table_depth:
            if tag == "tr":
                self.end_text_block()
        elif tag in HEADINGS or tag in ("p", "pre"):
            self.end_text_block()
            self.in_code_block = False
        elif tag == "li" and len(self.containers) > 1:
            self.end_text_block()
            self.containers.pop()
        elif tag in ("ul", "ol") and self.lists:
            finished = self.lists.pop()
            if finished["content"]:
                self.containers[-1].append(finished)

    def handle_data(self, data: str) -> None:
        if self.in_code_block:
            for index, line in enumerate(data.rstrip("\n").split("\n")):
                if index:
                    self.add_inline({"type": "hardBreak"})
                if line:
                    self.add_text(line)
            return

        if self.table_depth and "\n" in data and not data.strip():
            return  # Only the line break between two table cells.

        text = data.replace("\r", "").replace("\n", " ")
        is_layout_space = not text.strip() and not (
            self.text_block and self.text_block["content"]
        )
        if text and not is_layout_space:
            self.add_text(text)
