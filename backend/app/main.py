"""FastAPI application."""

from fastapi import FastAPI
from sqlalchemy import text

from app.auth import DbSession
from app.errors import register_error_handlers
from app.routes import auth, documents, shares, suggestions

app = FastAPI(title="Ajaia Docs API", docs_url="/api/docs", openapi_url="/api/openapi.json")

register_error_handlers(app)
app.include_router(auth.router)
app.include_router(documents.router)
app.include_router(shares.router)
app.include_router(suggestions.router)


@app.get("/api/health", tags=["health"])
def health(db: DbSession) -> dict[str, str]:
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": db.get_bind().dialect.name}
