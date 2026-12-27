"""Who can do what with a document. Every document route goes through here."""

import uuid
from enum import StrEnum

from sqlalchemy.orm import Session

from app.errors import AppError
from app.models import Document, DocumentShare, User


class Role(StrEnum):
    VIEWER = "viewer"
    SUGGESTER = "suggester"
    EDITOR = "editor"
    OWNER = "owner"


class ShareRole(StrEnum):
    """Roles an owner can give. Ownership itself cannot be shared."""

    VIEWER = Role.VIEWER
    SUGGESTER = Role.SUGGESTER
    EDITOR = Role.EDITOR


# Each role can do everything the roles before it can.
RANKING = [Role.VIEWER, Role.SUGGESTER, Role.EDITOR, Role.OWNER]

DENIED = {
    Role.SUGGESTER: "You can only read this document.",
    Role.EDITOR: "You do not have permission to edit this document.",
    Role.OWNER: "Only the owner can do this.",
}


def get_role(db: Session, document: Document, user: User) -> Role | None:
    if document.owner_id == user.id:
        return Role.OWNER
    share = db.get(DocumentShare, (document.id, user.id))
    return Role(share.role) if share else None


def open_document(
    db: Session, document_id: uuid.UUID, user: User, needs: Role = Role.VIEWER
) -> tuple[Document, Role]:
    """Load a document, making sure the user has at least the needed role.

    Missing and private documents give the same answer, so nobody can use
    this to find out which documents exist.
    """
    document = db.get(Document, document_id)
    role = get_role(db, document, user) if document else None
    if document is None or role is None:
        raise AppError(
            404,
            "document_not_found",
            "This document does not exist, or you do not have access to it.",
        )
    if RANKING.index(role) < RANKING.index(needs):
        raise AppError(403, "not_allowed", DENIED[needs])
    return document, role
