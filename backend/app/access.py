"""Who can do what with a document. Every document route goes through here."""

import uuid
from enum import StrEnum

from sqlalchemy.orm import Session

from app.errors import AppError
from app.models import Document, User


class Role(StrEnum):
    OWNER = "owner"


def get_role(document: Document, user: User) -> Role | None:
    if document.owner_id == user.id:
        return Role.OWNER
    return None


def open_document(
    db: Session, document_id: uuid.UUID, user: User
) -> tuple[Document, Role]:
    """Load a document the user can read.

    Missing and forbidden documents give the same answer, so nobody can use
    this to find out which documents exist.
    """
    document = db.get(Document, document_id)
    role = get_role(document, user) if document else None
    if document is None or role is None:
        raise AppError(
            404,
            "document_not_found",
            "This document does not exist, or you do not have access to it.",
        )
    return document, role
