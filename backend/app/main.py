"""FastAPI application."""

import logging
import uuid
from typing import Annotated

from fastapi import Depends, FastAPI, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import User

logger = logging.getLogger("ajaia_docs")

app = FastAPI(title="Ajaia Docs API", docs_url="/api/docs", openapi_url="/api/openapi.json")

DbSession = Annotated[Session, Depends(get_db)]


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    email: str


@app.exception_handler(SQLAlchemyError)
def handle_database_error(_request: Request, error: SQLAlchemyError) -> JSONResponse:
    # Details go to the server log only; they can include connection info.
    logger.error("Database error", exc_info=error)
    return JSONResponse(
        status_code=503,
        content={
            "error": {
                "code": "database_unavailable",
                "message": "The database is not available right now. Please try again.",
            }
        },
    )


@app.get("/api/health")
def health(db: DbSession) -> dict[str, str]:
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": db.get_bind().dialect.name}


@app.get("/api/auth/demo-users")
def list_demo_users(db: DbSession) -> list[UserOut]:
    return db.scalars(select(User).order_by(User.name)).all()
