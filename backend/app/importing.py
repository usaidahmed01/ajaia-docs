"""Read an uploaded file and turn it into an editor document."""

import io
import re
import zipfile
from pathlib import PurePath
from typing import Any

import mammoth
from markdown_it import MarkdownIt

from app.content import clean_document
from app.html_to_document import convert_html

MAX_FILE_BYTES = 2 * 1024 * 1024
# A small .docx can unpack to something enormous, so limit that as well.
MAX_UNPACKED_XML_BYTES = 10 * 1024 * 1024

WORD_STYLES = """
u => u
strike => s
p[style-name='Title'] => h1:fresh
p[style-name='Subtitle'] => h2:fresh
"""


class ImportFailed(ValueError):
    """The file cannot be imported. The message is safe to show the user."""


def import_file(filename: str, data: bytes) -> tuple[dict[str, Any], list[str]]:
    """Return the document and a list of what was left out."""
    reader = READERS.get(PurePath(filename).suffix.lower())
    if reader is None:
        raise ImportFailed("This file type is not supported. Use .txt, .md or .docx.")
    if len(data) > MAX_FILE_BYTES:
        raise ImportFailed("This file is too large. The limit is 2 MB.")
    if not data.strip():
        raise ImportFailed("This file is empty.")

    document, skipped = reader(data)
    return clean_document(document), skipped


def _decode(data: bytes) -> str:
    try:
        # Windows Notepad can save "Unicode" files as UTF-16.
        is_utf16 = data.startswith((b"\xff\xfe", b"\xfe\xff"))
        text = data.decode("utf-16" if is_utf16 else "utf-8-sig")
    except UnicodeDecodeError as error:
        raise ImportFailed(
            "This file could not be read as text. Save it as UTF-8 and try again."
        ) from error
    if "\x00" in text:
        raise ImportFailed("This does not look like a text file.")
    return text.replace("\r\n", "\n").replace("\r", "\n")


def _read_text(data: bytes) -> tuple[dict[str, Any], list[str]]:
    """Blank lines separate paragraphs. Single line breaks are kept."""
    blocks = []
    for paragraph in re.split(r"\n\s*\n", _decode(data).strip("\n")):
        content: list[dict[str, Any]] = []
        for index, line in enumerate(paragraph.split("\n")):
            if index:
                content.append({"type": "hardBreak"})
            if line:
                content.append({"type": "text", "text": line})
        blocks.append({"type": "paragraph", "content": content})
    return {"type": "doc", "content": blocks}, []


def _read_markdown(data: bytes) -> tuple[dict[str, Any], list[str]]:
    # With "html" off, raw HTML in the file is kept as visible text.
    parser = MarkdownIt("commonmark", {"html": False})
    parser.enable(["table", "strikethrough"])
    return convert_html(parser.render(_decode(data)))


def _read_word(data: bytes) -> tuple[dict[str, Any], list[str]]:
    damaged = ImportFailed(
        "This Word file could not be opened. It may be damaged or password-protected."
    )
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            parts = archive.infolist()
    except zipfile.BadZipFile as error:
        raise damaged from error

    if not any(part.filename == "word/document.xml" for part in parts):
        raise damaged
    xml_bytes = sum(
        part.file_size for part in parts if part.filename.endswith((".xml", ".rels"))
    )
    if xml_bytes > MAX_UNPACKED_XML_BYTES:
        raise ImportFailed("This Word file is too large once unpacked.")

    try:
        html = mammoth.convert_to_html(
            io.BytesIO(data),
            style_map=WORD_STYLES,
            # Leave the image data out. The empty tag still tells us it was there.
            convert_image=mammoth.images.img_element(lambda _image: {}),
        ).value
    except Exception as error:
        # The parser raises many different errors for malformed files.
        raise damaged from error
    return convert_html(html)


READERS = {".txt": _read_text, ".md": _read_markdown, ".docx": _read_word}
