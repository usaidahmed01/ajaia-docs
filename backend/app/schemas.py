"""Request and response bodies."""

import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.access import Role, ShareRole

DEFAULT_TITLE = "Untitled document"
MAX_TITLE_LENGTH = 200


def tidy_title(value: str) -> str:
    return " ".join(value.replace("\x00", "").split()) or DEFAULT_TITLE


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    email: str


class LoginIn(BaseModel):
    email: str


class DocumentTitleIn(BaseModel):
    title: str = DEFAULT_TITLE

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: str) -> str:
        title = tidy_title(value)
        if len(title) > MAX_TITLE_LENGTH:
            raise ValueError(f"use at most {MAX_TITLE_LENGTH} characters")
        return title


class DocumentContentIn(BaseModel):
    content: dict[str, Any]
    base_version: int = Field(ge=1)


class DocumentSummary(BaseModel):
    id: uuid.UUID
    title: str
    owner: UserOut
    role: Role
    updated_at: datetime


class DocumentOut(DocumentSummary):
    content: dict[str, Any]
    version: int


class ImportResult(BaseModel):
    document: DocumentSummary
    # Parts of the file that could not be kept, in words the user understands.
    skipped: list[str]


class DocumentList(BaseModel):
    owned: list[DocumentSummary]
    shared: list[DocumentSummary]


class SaveResult(BaseModel):
    version: int
    updated_at: datetime


class ShareIn(BaseModel):
    email: str
    role: ShareRole


class ShareOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user: UserOut
    role: ShareRole
