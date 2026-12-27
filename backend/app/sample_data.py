"""Sample documents, so the demo shows every role as soon as you sign in."""

import copy
import uuid
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.access import Role
from app.models import Document, DocumentShare, Suggestion, User

# Fixed ids let the seed script see that the samples already exist.
WELCOME_ID = uuid.uuid5(uuid.NAMESPACE_URL, "ajaia-docs/welcome")
KICKOFF_ID = uuid.uuid5(uuid.NAMESPACE_URL, "ajaia-docs/kickoff")


def _text(value: str, *marks: str) -> dict[str, Any]:
    node: dict[str, Any] = {"type": "text", "text": value}
    if marks:
        node["marks"] = [{"type": mark} for mark in marks]
    return node


def _paragraph(*parts: str | dict[str, Any]) -> dict[str, Any]:
    content = [_text(part) if isinstance(part, str) else part for part in parts]
    return {"type": "paragraph", "content": content}


def _heading(level: int, value: str) -> dict[str, Any]:
    return {"type": "heading", "attrs": {"level": level}, "content": [_text(value)]}


def _list(kind: str, *items: str) -> dict[str, Any]:
    content = [{"type": "listItem", "content": [_paragraph(item)]} for item in items]
    node: dict[str, Any] = {"type": kind, "content": content}
    if kind == "orderedList":
        node["attrs"] = {"start": 1}
    return node


WELCOME = {
    "type": "doc",
    "content": [
        _heading(1, "Product launch plan"),
        _paragraph(
            "This plan covers the ",
            _text("spring release", "bold"),
            ". Everyone on the team can read it, and changes from reviewers are ",
            _text("approved before they appear", "italic"),
            ".",
        ),
        _heading(2, "Goals"),
        _list(
            "bulletList",
            "Release to the first 50 customers",
            "Answer support questions within one day",
            "Collect feedback from every customer",
        ),
        _heading(2, "Timeline"),
        _list(
            "orderedList",
            "Finish testing by Monday",
            "Invite the first customers",
            "Review feedback with the team",
        ),
        _heading(2, "Open questions"),
        _paragraph("Who will write the announcement?"),
    ],
}


def _suggested_welcome() -> dict[str, Any]:
    """Lina's version: one edit, one new step and one answered question."""
    content = copy.deepcopy(WELCOME)
    blocks = content["content"]
    blocks[5] = _list(
        "orderedList",
        "Finish testing by Wednesday",
        "Write a short help guide",
        "Invite the first customers",
        "Review feedback with the team",
    )
    blocks[7] = _paragraph(
        "Who will write the announcement? ", _text("Lina can do it.", "bold")
    )
    return content


KICKOFF = {
    "type": "doc",
    "content": [
        _heading(1, "Client kickoff notes"),
        _paragraph("Attendees: Omar, Sara and the client team"),
        _heading(2, "Decisions"),
        _list(
            "bulletList",
            "Weekly check-in every Tuesday",
            "Sara is the main contact",
        ),
        _heading(2, "Next steps"),
        _list("orderedList", "Share the project plan", "Set up access for the client"),
    ],
}


def add_sample_documents(session: Session) -> None:
    """Add any sample that is missing. Existing documents are never changed."""
    users = {user.email.split("@")[0]: user for user in session.scalars(select(User))}

    def share(document: Document, name: str, role: Role) -> None:
        session.add(
            DocumentShare(document=document, user=users[name], role=role.value)
        )

    if session.get(Document, WELCOME_ID) is None:
        welcome = Document(
            id=WELCOME_ID,
            owner=users["sara"],
            title="Product launch plan",
            content=WELCOME,
            version=1,
        )
        session.add(welcome)
        session.flush()
        share(welcome, "omar", Role.EDITOR)
        share(welcome, "lina", Role.SUGGESTER)
        share(welcome, "ben", Role.VIEWER)
        session.add(
            Suggestion(
                document=welcome,
                author=users["lina"],
                base_version=1,
                base_content=WELCOME,
                content=_suggested_welcome(),
                note="Testing needs two more days, and I can write the announcement.",
            )
        )

    if session.get(Document, KICKOFF_ID) is None:
        kickoff = Document(
            id=KICKOFF_ID,
            owner=users["omar"],
            title="Client kickoff notes",
            content=KICKOFF,
        )
        session.add(kickoff)
        session.flush()
        share(kickoff, "sara", Role.EDITOR)

    session.commit()
