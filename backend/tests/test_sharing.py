import pytest
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import DocumentShare
from tests.test_documents import FORMATTED, create, save


@pytest.fixture
def people(sign_in):
    return {name: sign_in(name) for name in ("sara", "omar", "lina", "ben")}


@pytest.fixture
def document_id(people):
    """Sara's document: Omar can edit, Ben can only view, Lina has no access."""
    document_id = create(people["sara"])["id"]
    assert share(people["sara"], document_id, "omar", "editor").status_code == 200
    assert share(people["sara"], document_id, "ben", "viewer").status_code == 200
    return document_id


def share(client, document_id, name, role):
    return client.post(
        f"/api/documents/{document_id}/shares",
        json={"email": f"{name}@example.com", "role": role},
    )


# Expected status for the owner, an editor, a viewer and an outsider.
@pytest.mark.parametrize(
    ("action", "expected"),
    [
        ("read", (200, 200, 200, 404)),
        ("rename", (200, 200, 403, 404)),
        ("save", (200, 200, 403, 404)),
        ("list shares", (200, 403, 403, 404)),
        ("share", (200, 403, 403, 404)),
        ("remove access", (204, 403, 403, 404)),
        ("delete", (204, 403, 403, 404)),
    ],
)
@pytest.mark.parametrize(
    ("position", "name"), list(enumerate(["sara", "omar", "ben", "lina"]))
)
def test_each_role_can_do_only_what_it_should(
    people, document_id, action, expected, position, name
):
    client = people[name]
    path = f"/api/documents/{document_id}"
    omar_id = people["omar"].get("/api/auth/me").json()["id"]

    response = {
        "read": lambda: client.get(path),
        "rename": lambda: client.patch(path, json={"title": "New"}),
        "save": lambda: save(client, document_id, FORMATTED, 1),
        "list shares": lambda: client.get(f"{path}/shares"),
        "share": lambda: share(client, document_id, "lina", "viewer"),
        "remove access": lambda: client.delete(f"{path}/shares/{omar_id}"),
        "delete": lambda: client.delete(path),
    }[action]()

    assert response.status_code == expected[position]


def test_owned_and_shared_documents_are_listed_separately(people, document_id):
    sara = people["sara"].get("/api/documents").json()
    omar = people["omar"].get("/api/documents").json()

    assert [item["id"] for item in sara["owned"]] == [document_id]
    assert sara["shared"] == []
    assert omar["owned"] == []
    [shared] = omar["shared"]
    assert (shared["id"], shared["role"]) == (document_id, "editor")
    assert shared["owner"]["name"] == "Sara Khan"


def test_sharing_again_changes_the_role(people, document_id):
    share(people["sara"], document_id, "omar", "viewer")

    shares = people["sara"].get(f"/api/documents/{document_id}/shares").json()
    assert [(item["user"]["name"], item["role"]) for item in shares] == [
        ("Omar Malik", "viewer"),
        ("Ben Carter", "viewer"),
    ]
    assert save(people["omar"], document_id, FORMATTED, 1).status_code == 403


def test_removed_people_lose_access_at_once(people, document_id):
    ben_id = people["ben"].get("/api/auth/me").json()["id"]
    people["sara"].delete(f"/api/documents/{document_id}/shares/{ben_id}")

    assert people["ben"].get(f"/api/documents/{document_id}").status_code == 404
    assert people["ben"].get("/api/documents").json()["shared"] == []


@pytest.mark.parametrize(
    ("email", "role", "status"),
    [
        ("nobody@example.com", "viewer", 404),
        ("sara@example.com", "editor", 422),
        ("lina@example.com", "owner", 422),
    ],
)
def test_invalid_shares_are_refused(people, document_id, email, role, status):
    response = people["sara"].post(
        f"/api/documents/{document_id}/shares", json={"email": email, "role": role}
    )
    assert response.status_code == status


def test_deleting_a_document_removes_its_shares(people, document_id, engine):
    people["sara"].delete(f"/api/documents/{document_id}")

    with Session(engine) as session:
        assert session.scalar(select(func.count()).select_from(DocumentShare)) == 0
