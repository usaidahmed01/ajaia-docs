from fastapi import APIRouter, Response
from sqlalchemy import select

from app.auth import CurrentUser, DbSession, end_session, start_session
from app.errors import AppError
from app.models import User
from app.schemas import LoginIn, UserOut

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.get("/demo-users")
def list_demo_users(db: DbSession) -> list[UserOut]:
    return db.scalars(select(User).order_by(User.name)).all()


@router.post("/login")
def login(body: LoginIn, response: Response, db: DbSession) -> UserOut:
    user = db.scalar(select(User).where(User.email == body.email.strip().lower()))
    if user is None:
        raise AppError(404, "unknown_user", "There is no demo user with that email.")
    start_session(response, user)
    return user


@router.post("/logout", status_code=204)
def logout(response: Response) -> None:
    end_session(response)


@router.get("/me")
def me(user: CurrentUser) -> UserOut:
    return user
