"""Demo sign-in: a signed, HTTP-only cookie holding the user's id.

There are no passwords because every account is a seeded demo user.
"""

import uuid
from typing import Annotated

from fastapi import Cookie, Depends, Response
from itsdangerous import BadSignature, URLSafeTimedSerializer
from sqlalchemy.orm import Session

from app.config import IS_DEPLOYED, SESSION_SECRET
from app.db import get_db
from app.errors import AppError
from app.models import User

COOKIE_NAME = "ajaia_session"
SESSION_SECONDS = 7 * 24 * 60 * 60

serializer = URLSafeTimedSerializer(SESSION_SECRET, salt="session")

DbSession = Annotated[Session, Depends(get_db)]


def start_session(response: Response, user: User) -> None:
    response.set_cookie(
        COOKIE_NAME,
        serializer.dumps(str(user.id)),
        max_age=SESSION_SECONDS,
        httponly=True,
        secure=IS_DEPLOYED,
        samesite="lax",
    )


def end_session(response: Response) -> None:
    response.delete_cookie(
        COOKIE_NAME, httponly=True, secure=IS_DEPLOYED, samesite="lax"
    )


def get_current_user(
    db: DbSession, ajaia_session: Annotated[str | None, Cookie()] = None
) -> User:
    user = None
    if ajaia_session:
        try:
            user_id = serializer.loads(ajaia_session, max_age=SESSION_SECONDS)
            user = db.get(User, uuid.UUID(user_id))
        except (BadSignature, ValueError):
            pass  # Expired or tampered cookies count as signed out.

    if user is None:
        raise AppError(401, "not_signed_in", "Please sign in to continue.")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
