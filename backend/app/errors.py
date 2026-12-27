"""One error shape for the whole API, with messages that are safe to show users."""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from starlette.exceptions import HTTPException

logger = logging.getLogger("ajaia_docs")


class AppError(Exception):
    def __init__(self, status: int, code: str, message: str):
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message


def error_response(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(
        status_code=status, content={"error": {"code": code, "message": message}}
    )


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    def handle_app_error(_request: Request, error: AppError) -> JSONResponse:
        return error_response(error.status, error.code, error.message)

    @app.exception_handler(HTTPException)
    def handle_http_error(_request: Request, error: HTTPException) -> JSONResponse:
        return error_response(error.status_code, "http_error", str(error.detail))

    @app.exception_handler(RequestValidationError)
    def handle_invalid_request(
        _request: Request, error: RequestValidationError
    ) -> JSONResponse:
        first = error.errors()[0]
        field = first["loc"][-1]
        return error_response(
            422, "invalid_request", f"Invalid value for {field}: {first['msg']}."
        )

    @app.exception_handler(SQLAlchemyError)
    def handle_database_error(_request: Request, error: SQLAlchemyError) -> JSONResponse:
        # Details go to the server log only; they can include connection info.
        logger.error("Database error", exc_info=error)
        return error_response(
            503,
            "database_unavailable",
            "The database is not available right now. Please try again.",
        )
