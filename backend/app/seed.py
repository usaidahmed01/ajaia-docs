"""Create the tables, demo users and sample documents.

Safe to run more than once: uv run python -m app.seed

To delete every document and start again from the samples:
uv run python -m app.seed --reset
"""

import sys

from sqlalchemy import Engine, delete, select, text
from sqlalchemy.orm import Session

from app.db import Base, engine
from app.models import Document, DocumentShare, Suggestion, User
from app.sample_data import add_sample_documents

DEMO_USERS = [
    ("Sara Khan", "sara@example.com"),
    ("Omar Malik", "omar@example.com"),
    ("Lina Torres", "lina@example.com"),
    ("Ben Carter", "ben@example.com"),
]


def create_tables(target: Engine) -> None:
    Base.metadata.create_all(target)

    if target.dialect.name == "postgresql":
        # Supabase can expose tables through its own public API. Row Level
        # Security with no policies blocks that, leaving only this backend.
        with target.begin() as connection:
            for table in Base.metadata.sorted_tables:
                connection.execute(
                    text(f'ALTER TABLE "{table.name}" ENABLE ROW LEVEL SECURITY')
                )


def seed_users(session: Session) -> None:
    existing = set(session.scalars(select(User.email)))
    for name, email in DEMO_USERS:
        if email not in existing:
            session.add(User(name=name, email=email))
    session.commit()


def delete_all_documents(session: Session) -> None:
    for table in (Suggestion, DocumentShare, Document):
        session.execute(delete(table))
    session.commit()


if __name__ == "__main__":
    create_tables(engine)
    with Session(engine) as session:
        seed_users(session)
        if "--reset" in sys.argv[1:]:
            delete_all_documents(session)
        add_sample_documents(session)
    print(f"Database ready ({engine.dialect.name}).")
