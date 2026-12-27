import io
import zipfile

import pytest

WORD_NAMESPACE = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"


def text(value, *marks):
    node = {"type": "text", "text": value}
    if marks:
        node["marks"] = [{"type": mark} for mark in marks]
    return node


def paragraph(*content):
    return {"type": "paragraph", "content": list(content)}


def heading(level, *content):
    return {"type": "heading", "attrs": {"level": level}, "content": list(content)}


def bullets(*items):
    content = [{"type": "listItem", "content": list(item)} for item in items]
    return {"type": "bulletList", "content": content}


def word_file(body, extra_files=None):
    """Build a small but real .docx in memory."""
    office = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
    package = "http://schemas.openxmlformats.org/package/2006"
    files = {
        "[Content_Types].xml": f"""<Types xmlns="{package}/content-types">
            <Default Extension="rels"
             ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
            <Default Extension="xml" ContentType="application/xml"/></Types>""",
        "_rels/.rels": f"""<Relationships xmlns="{package}/relationships">
            <Relationship Id="r1" Type="{office}/officeDocument"
             Target="word/document.xml"/></Relationships>""",
        "word/_rels/document.xml.rels": f"""
            <Relationships xmlns="{package}/relationships">
            <Relationship Id="r1" Type="{office}/numbering" Target="numbering.xml"/>
            <Relationship Id="r2" Type="{office}/styles" Target="styles.xml"/>
            </Relationships>""".strip(),
        "word/styles.xml": f"""<w:styles xmlns:w="{WORD_NAMESPACE}">
            <w:style w:type="paragraph" w:styleId="H2"><w:name w:val="heading 2"/>
            </w:style></w:styles>""",
        "word/numbering.xml": f"""<w:numbering xmlns:w="{WORD_NAMESPACE}">
            <w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0">
            <w:numFmt w:val="bullet"/></w:lvl></w:abstractNum>
            <w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>""",
        "word/document.xml": f"""<w:document xmlns:w="{WORD_NAMESPACE}">
            <w:body>{body}</w:body></w:document>""",
        **(extra_files or {}),
    }
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        for name, content in files.items():
            archive.writestr(name, content)
    return buffer.getvalue()


@pytest.fixture
def upload(sign_in):
    """Upload a file as Sara. Returns the response and the stored document."""
    sara = sign_in("sara")

    def _upload(name, data):
        response = sara.post("/api/documents/import", files={"file": (name, data)})
        if response.status_code != 201:
            assert sara.get("/api/documents").json()["owned"] == []
            return response, None
        document_id = response.json()["document"]["id"]
        return response, sara.get(f"/api/documents/{document_id}").json()

    return _upload


def test_text_file_keeps_paragraphs_and_line_breaks(upload):
    response, document = upload("Meeting notes.txt", b"One\r\nTwo\r\n\r\nThree")

    assert document["title"] == "Meeting notes"
    assert document["role"] == "owner"
    assert document["content"]["content"] == [
        paragraph(text("One"), {"type": "hardBreak"}, text("Two")),
        paragraph(text("Three")),
    ]
    assert response.json()["skipped"] == []


@pytest.mark.parametrize("encoding", ["utf-8", "utf-8-sig", "utf-16"])
def test_text_files_can_use_any_language(upload, encoding):
    _, document = upload("notes.txt", "کراچی café".encode(encoding))
    assert document["content"]["content"] == [paragraph(text("کراچی café"))]


def test_markdown_formatting_becomes_editor_formatting(upload):
    source = """# Plan

Ship **bold** and *careful*
work.

- One
  - Nested
- Two

4. Four
"""
    response, document = upload("plan.md", source.encode())

    assert document["content"]["content"] == [
        heading(1, text("Plan")),
        paragraph(
            text("Ship "),
            text("bold", "bold"),
            text(" and "),
            text("careful", "italic"),
            text(" work."),
        ),
        bullets(
            [paragraph(text("One")), bullets([paragraph(text("Nested"))])],
            [paragraph(text("Two"))],
        ),
        {
            "type": "orderedList",
            "attrs": {"start": 4},
            "content": [{"type": "listItem", "content": [paragraph(text("Four"))]}],
        },
    ]
    assert response.json()["skipped"] == []


def test_markdown_reports_what_it_could_not_keep(upload):
    source = """![Chart](chart.png)

Read [the guide](https://example.com).

| Name | Role |
| ---- | ---- |
| Sara | Owner |

<script>alert(1)</script>
"""
    response, document = upload("plan.md", source.encode())

    assert response.json()["skipped"] == [
        "images",
        "links (their text is kept)",
        "table layout",
    ]
    lines = [
        "".join(part["text"] for part in block["content"])
        for block in document["content"]["content"]
    ]
    assert lines == [
        "Read the guide.",
        "Name | Role",
        "Sara | Owner",
        "<script>alert(1)</script>",
    ]


def test_word_formatting_becomes_editor_formatting(upload):
    body = """
    <w:p><w:pPr><w:pStyle w:val="H2"/></w:pPr><w:r><w:t>Goals</w:t></w:r></w:p>
    <w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Bold</w:t></w:r>
      <w:r><w:rPr><w:i/></w:rPr><w:t>Italic</w:t></w:r>
      <w:r><w:rPr><w:u w:val="single"/></w:rPr><w:t>Underline</w:t></w:r></w:p>
    <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr>
      <w:r><w:t>Item</w:t></w:r></w:p>"""
    _, document = upload("Goals.DOCX", word_file(body))

    assert document["title"] == "Goals"
    assert document["content"]["content"] == [
        heading(2, text("Goals")),
        paragraph(
            text("Bold", "bold"),
            text("Italic", "italic"),
            text("Underline", "underline"),
        ),
        bullets([paragraph(text("Item"))]),
    ]


@pytest.mark.parametrize(
    ("name", "data", "message"),
    [
        ("report.pdf", b"%PDF-1.7", "not supported"),
        ("no-extension", b"text", "not supported"),
        ("empty.txt", b" \n ", "empty"),
        ("large.txt", b"a" * (2 * 1024 * 1024 + 1), "too large"),
        ("photo.txt", b"\x89PNG\r\n\x1a\n\x00", "could not be read"),
        ("zeros.txt", b"a\x00b", "does not look like"),
        ("renamed.docx", b"plain text", "could not be opened"),
        ("broken.docx", word_file("<w:p>"), "could not be opened"),
        (
            "bomb.docx",
            word_file("", {"word/extra.xml": "0" * (11 * 1024 * 1024)}),
            "too large once unpacked",
        ),
    ],
    ids=lambda value: value if isinstance(value, str) and "." in value else "",
)
def test_bad_files_are_refused_and_create_nothing(upload, name, data, message):
    response, document = upload(name, data)

    assert response.status_code == 422
    assert message in response.json()["error"]["message"]
    assert document is None


def test_import_needs_a_signed_in_user(sign_in):
    sara = sign_in("sara")
    sara.post("/api/auth/logout")
    response = sara.post("/api/documents/import", files={"file": ("a.txt", b"Hi")})
    assert response.status_code == 401
