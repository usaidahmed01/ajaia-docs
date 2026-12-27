import uuid

from fastapi import APIRouter
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.access import Role, open_document
from app.auth import CurrentUser, DbSession
from app.errors import AppError
from app.models import DocumentShare, User
from app.schemas import ShareIn, ShareOut

router = APIRouter(prefix="/api/documents/{document_id}/shares", tags=["sharing"])


@router.get("")
def list_shares(
    document_id: uuid.UUID, user: CurrentUser, db: DbSession
) -> list[ShareOut]:
    open_document(db, document_id, user, needs=Role.OWNER)
    return db.scalars(
        select(DocumentShare)
        .where(DocumentShare.document_id == document_id)
        .options(joinedload(DocumentShare.user))
        .order_by(DocumentShare.created_at)
    ).all()


@router.post("")
def share_document(
    document_id: uuid.UUID, body: ShareIn, user: CurrentUser, db: DbSession
) -> ShareOut:
    """Give someone access, or change the role they already have."""
    open_document(db, document_id, user, needs=Role.OWNER)

    person = db.scalar(select(User).where(User.email == body.email.strip().lower()))
    if person is None:
        raise AppError(404, "unknown_user", "Nobody here uses that email address.")
    if person.id == user.id:
        raise AppError(422, "already_owner", "You already own this document.")

    share = db.get(DocumentShare, (document_id, person.id))
    if share is None:
        share = DocumentShare(document_id=document_id, user=person)
        db.add(share)
    share.role = body.role.value
    db.commit()
    return share


@router.delete("/{user_id}", status_code=204)
def remove_access(
    document_id: uuid.UUID, user_id: uuid.UUID, user: CurrentUser, db: DbSession
) -> None:
    open_document(db, document_id, user, needs=Role.OWNER)
    share = db.get(DocumentShare, (document_id, user_id))
    if share is not None:
        db.delete(share)
        db.commit()
