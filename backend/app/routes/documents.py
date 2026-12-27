import uuid
from pathlib import PurePath

from fastapi import APIRouter, UploadFile
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session, defer, joinedload

from app.access import Role, open_document
from app.auth import CurrentUser, DbSession
from app.content import InvalidContent, clean_document, empty_document
from app.errors import AppError
from app.importing import MAX_FILE_BYTES, ImportFailed, import_file
from app.models import Document, DocumentShare, Suggestion, utc_now
from app.schemas import (
    MAX_TITLE_LENGTH,
    DocumentContentIn,
    DocumentList,
    DocumentOut,
    DocumentSummary,
    DocumentTitleIn,
    ImportResult,
    SaveResult,
    SuggestionStatus,
    tidy_title,
)

router = APIRouter(prefix="/api/documents", tags=["documents"])


def count_pending(db: Session, document_ids: list[uuid.UUID]) -> dict[uuid.UUID, int]:
    rows = db.execute(
        select(Suggestion.document_id, func.count())
        .where(
            Suggestion.document_id.in_(document_ids),
            Suggestion.status == SuggestionStatus.PENDING,
        )
        .group_by(Suggestion.document_id)
    )
    return {document_id: count for document_id, count in rows}


def to_summary(
    document: Document, role: Role, pending: dict[uuid.UUID, int] | None = None
) -> DocumentSummary:
    return DocumentSummary(
        id=document.id,
        title=document.title,
        owner=document.owner,
        role=role,
        updated_at=document.updated_at,
        pending_suggestions=(pending or {}).get(document.id, 0),
    )


def to_document(
    document: Document, role: Role, pending: dict[uuid.UUID, int] | None = None
) -> DocumentOut:
    return DocumentOut(
        **to_summary(document, role, pending).model_dump(),
        content=document.content,
        version=document.version,
    )


@router.get("")
def list_documents(user: CurrentUser, db: DbSession) -> DocumentList:
    owned = db.scalars(
        select(Document)
        .where(Document.owner_id == user.id)
        .options(joinedload(Document.owner), defer(Document.content))
        .order_by(Document.updated_at.desc())
    ).all()
    shared = db.execute(
        select(Document, DocumentShare.role)
        .join(DocumentShare, DocumentShare.document_id == Document.id)
        .where(DocumentShare.user_id == user.id)
        .options(joinedload(Document.owner), defer(Document.content))
        .order_by(Document.updated_at.desc())
    )
    pending = count_pending(db, [item.id for item in owned])
    return DocumentList(
        owned=[to_summary(item, Role.OWNER, pending) for item in owned],
        shared=[to_summary(item, Role(role)) for item, role in shared],
    )


@router.post("", status_code=201)
def create_document(
    body: DocumentTitleIn, user: CurrentUser, db: DbSession
) -> DocumentOut:
    document = Document(owner=user, title=body.title, content=empty_document())
    db.add(document)
    db.commit()
    return to_document(document, Role.OWNER)


@router.post("/import", status_code=201)
def import_document(
    file: UploadFile, user: CurrentUser, db: DbSession
) -> ImportResult:
    """Create a new document from an uploaded file."""
    filename = file.filename or ""
    try:
        # One extra byte is enough to tell that a file is over the limit.
        content, skipped = import_file(filename, file.file.read(MAX_FILE_BYTES + 1))
    except (ImportFailed, InvalidContent) as error:
        raise AppError(422, "import_failed", str(error)) from error

    title = tidy_title(PurePath(filename).stem)[:MAX_TITLE_LENGTH]
    document = Document(owner=user, title=title, content=content)
    db.add(document)
    db.commit()
    return ImportResult(document=to_summary(document, Role.OWNER), skipped=skipped)


@router.get("/{document_id}")
def read_document(
    document_id: uuid.UUID, user: CurrentUser, db: DbSession
) -> DocumentOut:
    document, role = open_document(db, document_id, user)
    can_review = role in (Role.EDITOR, Role.OWNER)
    pending = count_pending(db, [document.id]) if can_review else None
    return to_document(document, role, pending)


@router.patch("/{document_id}")
def rename_document(
    document_id: uuid.UUID, body: DocumentTitleIn, user: CurrentUser, db: DbSession
) -> DocumentSummary:
    document, role = open_document(db, document_id, user, needs=Role.EDITOR)
    document.title = body.title
    document.updated_at = utc_now()
    db.commit()
    return to_summary(document, role)


@router.put("/{document_id}/content")
def save_content(
    document_id: uuid.UUID, body: DocumentContentIn, user: CurrentUser, db: DbSession
) -> SaveResult:
    document, _role = open_document(db, document_id, user, needs=Role.EDITOR)
    try:
        content = clean_document(body.content)
    except InvalidContent as error:
        raise AppError(422, "invalid_content", str(error)) from error

    # Checking the version inside the UPDATE means two people saving at the
    # same moment cannot both succeed and overwrite each other.
    saved_at = utc_now()
    result = db.execute(
        update(Document)
        .where(Document.id == document_id, Document.version == body.base_version)
        .values(content=content, version=Document.version + 1, updated_at=saved_at)
        .execution_options(synchronize_session=False)
    )
    if result.rowcount == 0:
        # If an earlier save worked but its reply was lost, a retry arrives with
        # the old version. The content is already stored, so that is a success.
        db.refresh(document)
        if document.content == content:
            return SaveResult(version=document.version, updated_at=document.updated_at)
        raise AppError(
            409, "version_conflict", "This document changed since you opened it."
        )
    db.commit()
    return SaveResult(version=body.base_version + 1, updated_at=saved_at)


@router.delete("/{document_id}", status_code=204)
def delete_document(document_id: uuid.UUID, user: CurrentUser, db: DbSession) -> None:
    document, _role = open_document(db, document_id, user, needs=Role.OWNER)
    db.delete(document)
    db.commit()
