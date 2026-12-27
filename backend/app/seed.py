"""Create the tables and demo users. Safe to run more than once.

Run with: uv run python -m app.seed
"""

from sqlalchemy import Engine, select, text
from sqlalchemy.orm import Session

from app.db import Base, engine
from app.models import User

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


if __name__ == "__main__":
    create_tables(engine)
    with Session(engine) as session:
        seed_users(session)
    print(f"Database ready ({engine.dialect.name}).")
