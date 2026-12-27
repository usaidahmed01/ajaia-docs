import uuid

from fastapi import APIRouter
from sqlalchemy import select, update
from sqlalchemy.orm import Session, defer, joinedload

from app.access import Role, open_document
from app.auth import CurrentUser, DbSession
from app.content import InvalidContent, clean_document
from app.errors import AppError
from app.models import Document, Suggestion, User, utc_now
from app.schemas import (
    SuggestionIn,
    SuggestionOut,
    SuggestionStatus,
    SuggestionSummary,
)

router = APIRouter(prefix="/api", tags=["suggestions"])


def to_summary(suggestion: Suggestion, document: Document) -> SuggestionSummary:
    is_pending = suggestion.status == SuggestionStatus.PENDING
    return SuggestionSummary(
        id=suggestion.id,
        author=suggestion.author,
        note=suggestion.note,
        status=suggestion.status,
        is_outdated=is_pending and suggestion.base_version != document.version,
        created_at=suggestion.created_at,
    )


def open_suggestion(
    db: Session, suggestion_id: uuid.UUID, user: User, needs: Role
) -> Suggestion:
    """Load a suggestion. Suggesters can open only their own."""
    missing = AppError(
        404,
        "suggestion_not_found",
        "This suggestion does not exist, or you do not have access to it.",
    )
    suggestion = db.get(Suggestion, suggestion_id)
    if suggestion is None:
        raise missing
    _document, role = open_document(db, suggestion.document_id, user, needs=needs)
    if role == Role.SUGGESTER and suggestion.author_id != user.id:
        raise missing
    return suggestion


def resolve(db: Session, suggestion: Suggestion, status: SuggestionStatus) -> None:
    """Record the decision. Does not commit."""
    # The status check inside the UPDATE stops two decisions from both counting.
    result = db.execute(
        update(Suggestion)
        .where(
            Suggestion.id == suggestion.id,
            Suggestion.status == SuggestionStatus.PENDING,
        )
        .values(status=status.value, resolved_at=utc_now())
        .execution_options(synchronize_session=False)
    )
    if result.rowcount == 0:
        raise AppError(
            409, "already_resolved", "This suggestion was already accepted or rejected."
        )


@router.get("/documents/{document_id}/suggestions")
def list_suggestions(
    document_id: uuid.UUID, user: CurrentUser, db: DbSession
) -> list[SuggestionSummary]:
    document, role = open_document(db, document_id, user, needs=Role.SUGGESTER)
    query = (
        select(Suggestion)
        .where(Suggestion.document_id == document_id)
        .options(
            joinedload(Suggestion.author),
            defer(Suggestion.content),
            defer(Suggestion.base_content),
        )
        .order_by(Suggestion.created_at.desc())
    )
    if role == Role.SUGGESTER:
        query = query.where(Suggestion.author_id == user.id)
    return [to_summary(item, document) for item in db.scalars(query)]


@router.post("/documents/{document_id}/suggestions", status_code=201)
def create_suggestion(
    document_id: uuid.UUID, body: SuggestionIn, user: CurrentUser, db: DbSession
) -> SuggestionSummary:
    document, role = open_document(db, document_id, user, needs=Role.SUGGESTER)
    if role != Role.SUGGESTER:
        raise AppError(
            403, "can_edit_directly", "You can edit this document directly."
        )
    if document.version != body.base_version:
        raise AppError(
            409, "version_conflict", "This document changed since you opened it."
        )
    try:
        content = clean_document(body.content)
    except InvalidContent as error:
        raise AppError(422, "invalid_content", str(error)) from error
    if content == document.content:
        raise AppError(422, "no_changes", "You have not changed anything yet.")

    suggestion = Suggestion(
        document_id=document.id,
        author=user,
        base_version=document.version,
        base_content=document.content,
        content=content,
        note=body.note.replace("\x00", "").strip(),
    )
    db.add(suggestion)
    db.commit()
    return to_summary(suggestion, document)


@router.get("/suggestions/{suggestion_id}")
def read_suggestion(
    suggestion_id: uuid.UUID, user: CurrentUser, db: DbSession
) -> SuggestionOut:
    suggestion = open_suggestion(db, suggestion_id, user, needs=Role.SUGGESTER)
    return SuggestionOut(
        **to_summary(suggestion, suggestion.document).model_dump(),
        base_content=suggestion.base_content,
        content=suggestion.content,
    )


@router.post("/suggestions/{suggestion_id}/accept", status_code=204)
def accept_suggestion(
    suggestion_id: uuid.UUID, user: CurrentUser, db: DbSession
) -> None:
    """Replace the document with the suggested version, in one transaction."""
    suggestion = open_suggestion(db, suggestion_id, user, needs=Role.OWNER)
    resolve(db, suggestion, SuggestionStatus.ACCEPTED)

    result = db.execute(
        update(Document)
        .where(
            Document.id == suggestion.document_id,
            Document.version == suggestion.base_version,
        )
        .values(
            content=suggestion.content,
            version=Document.version + 1,
            updated_at=utc_now(),
        )
        .execution_options(synchronize_session=False)
    )
    if result.rowcount == 0:
        # Leaving without a commit also undoes the status change above.
        raise AppError(
            409,
            "suggestion_outdated",
            "The document changed after this suggestion was made, so accepting it "
            "would erase newer work.",
        )
    db.commit()


@router.post("/suggestions/{suggestion_id}/reject", status_code=204)
def reject_suggestion(
    suggestion_id: uuid.UUID, user: CurrentUser, db: DbSession
) -> None:
    suggestion = open_suggestion(db, suggestion_id, user, needs=Role.OWNER)
    resolve(db, suggestion, SuggestionStatus.REJECTED)
    db.commit()
