from sqlalchemy.orm import Session

from app.content import clean_document
from app.sample_data import KICKOFF, WELCOME, add_sample_documents
from app.seed import delete_all_documents


def seed(engine):
    with Session(engine) as session:
        add_sample_documents(session)


def roles(client):
    return {item["title"]: item["role"] for item in client.get("/api/documents").json()["shared"]}


def test_samples_show_every_role(engine, sign_in):
    seed(engine)
    seed(engine)  # Running it again must not add copies.

    [owned] = sign_in("sara").get("/api/documents").json()["owned"]
    assert (owned["title"], owned["pending_suggestions"]) == ("Product launch plan", 1)
    assert roles(sign_in("sara")) == {"Client kickoff notes": "editor"}
    assert roles(sign_in("omar")) == {"Product launch plan": "editor"}
    assert roles(sign_in("lina")) == {"Product launch plan": "suggester"}
    assert roles(sign_in("ben")) == {"Product launch plan": "viewer"}


def test_samples_use_only_supported_content():
    assert clean_document(WELCOME) == WELCOME
    assert clean_document(KICKOFF) == KICKOFF


def test_sample_suggestion_can_be_accepted(engine, sign_in):
    seed(engine)
    sara = sign_in("sara")
    [owned] = sara.get("/api/documents").json()["owned"]
    path = f"/api/documents/{owned['id']}"
    [suggestion] = sara.get(f"{path}/suggestions").json()

    assert sara.post(f"/api/suggestions/{suggestion['id']}/accept").status_code == 204
    assert "Write a short help guide" in str(sara.get(path).json()["content"])


def test_seeding_again_keeps_changes_and_reset_restores_samples(engine, sign_in):
    seed(engine)
    sara = sign_in("sara")
    [owned] = sara.get("/api/documents").json()["owned"]
    sara.patch(f"/api/documents/{owned['id']}", json={"title": "Changed"})

    seed(engine)
    assert sara.get("/api/documents").json()["owned"][0]["title"] == "Changed"

    with Session(engine) as session:
        delete_all_documents(session)
    seed(engine)
    [restored] = sara.get("/api/documents").json()["owned"]
    assert restored["title"] == "Product launch plan"
