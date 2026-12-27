import pytest

from tests.test_documents import FORMATTED, create, save
from tests.test_sharing import share

ORIGINAL = {"type": "doc", "content": [{"type": "paragraph"}]}


def note_document(value):
    text = {"type": "text", "text": value}
    return {"type": "doc", "content": [{"type": "paragraph", "content": [text]}]}


@pytest.fixture
def people(sign_in):
    return {name: sign_in(name) for name in ("sara", "omar", "lina", "ben")}


@pytest.fixture
def document_id(people):
    """Sara's document: Lina can suggest, Omar can edit, Ben can only view."""
    document_id = create(people["sara"])["id"]
    share(people["sara"], document_id, "lina", "suggester")
    share(people["sara"], document_id, "omar", "editor")
    share(people["sara"], document_id, "ben", "viewer")
    return document_id


def suggest(client, document_id, content=FORMATTED, base_version=1, note=""):
    return client.post(
        f"/api/documents/{document_id}/suggestions",
        json={"content": content, "base_version": base_version, "note": note},
    )


def read(client, document_id):
    return client.get(f"/api/documents/{document_id}").json()


def list_for(client, document_id):
    return client.get(f"/api/documents/{document_id}/suggestions")


def decide(client, suggestion_id, decision):
    return client.post(f"/api/suggestions/{suggestion_id}/{decision}")


def test_a_suggestion_waits_without_changing_the_document(people, document_id):
    created = suggest(people["lina"], document_id, note="  Clearer plan ")

    assert created.status_code == 201
    document = read(people["sara"], document_id)
    assert document["content"] == ORIGINAL
    assert document["version"] == 1
    assert document["pending_suggestions"] == 1
    [owned] = people["sara"].get("/api/documents").json()["owned"]
    assert owned["pending_suggestions"] == 1

    detail = people["sara"].get(f"/api/suggestions/{created.json()['id']}").json()
    assert detail["base_content"] == ORIGINAL
    assert detail["content"] == FORMATTED
    assert detail["note"] == "Clearer plan"
    assert detail["author"]["name"] == "Lina Torres"


def test_accepting_updates_the_document(people, document_id):
    suggestion_id = suggest(people["lina"], document_id).json()["id"]

    assert decide(people["sara"], suggestion_id, "accept").status_code == 204

    document = read(people["sara"], document_id)
    assert document["content"] == FORMATTED
    assert document["version"] == 2
    assert document["pending_suggestions"] == 0
    [suggestion] = list_for(people["lina"], document_id).json()
    assert suggestion["status"] == "accepted"
    assert suggestion["is_outdated"] is False


def test_rejecting_leaves_the_document_alone(people, document_id):
    suggestion_id = suggest(people["lina"], document_id).json()["id"]

    assert decide(people["sara"], suggestion_id, "reject").status_code == 204

    document = read(people["sara"], document_id)
    assert (document["content"], document["version"]) == (ORIGINAL, 1)
    [suggestion] = list_for(people["lina"], document_id).json()
    assert suggestion["status"] == "rejected"


def test_an_outdated_suggestion_cannot_erase_newer_work(people, document_id):
    suggestion_id = suggest(people["lina"], document_id).json()["id"]
    newer = note_document("Newer work")
    save(people["omar"], document_id, newer, 1)

    response = decide(people["sara"], suggestion_id, "accept")

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "suggestion_outdated"
    assert read(people["sara"], document_id)["content"] == newer
    [suggestion] = list_for(people["sara"], document_id).json()
    assert (suggestion["status"], suggestion["is_outdated"]) == ("pending", True)
    assert decide(people["sara"], suggestion_id, "reject").status_code == 204


@pytest.mark.parametrize("first", ["accept", "reject"])
@pytest.mark.parametrize("second", ["accept", "reject"])
def test_a_decision_is_final(people, document_id, first, second):
    suggestion_id = suggest(people["lina"], document_id).json()["id"]
    decide(people["sara"], suggestion_id, first)
    before = read(people["sara"], document_id)

    response = decide(people["sara"], suggestion_id, second)

    assert response.status_code == 409
    assert response.json()["error"]["code"] == "already_resolved"
    assert read(people["sara"], document_id) == before


@pytest.mark.parametrize("name", ["omar", "lina", "ben"])
@pytest.mark.parametrize("decision", ["accept", "reject"])
def test_only_the_owner_can_decide(people, document_id, name, decision):
    suggestion_id = suggest(people["lina"], document_id).json()["id"]

    assert decide(people[name], suggestion_id, decision).status_code == 403
    assert read(people["sara"], document_id)["version"] == 1


def test_suggesters_cannot_change_the_document_itself(people, document_id):
    lina = people["lina"]
    path = f"/api/documents/{document_id}"

    assert save(lina, document_id, FORMATTED, 1).status_code == 403
    assert lina.patch(path, json={"title": "Mine"}).status_code == 403
    assert lina.delete(path).status_code == 403


@pytest.mark.parametrize("name", ["sara", "omar", "ben"])
def test_only_suggesters_send_suggestions(people, document_id, name):
    assert suggest(people[name], document_id).status_code == 403


def test_suggesters_see_only_their_own_suggestions(people, document_id):
    share(people["sara"], document_id, "ben", "suggester")
    linas = suggest(people["lina"], document_id).json()["id"]

    assert list_for(people["ben"], document_id).json() == []
    assert people["ben"].get(f"/api/suggestions/{linas}").status_code == 404
    assert len(list_for(people["omar"], document_id).json()) == 1
    assert read(people["lina"], document_id)["pending_suggestions"] == 0


def test_viewers_cannot_see_suggestions(people, document_id):
    suggestion_id = suggest(people["lina"], document_id).json()["id"]

    assert list_for(people["ben"], document_id).status_code == 403
    assert people["ben"].get(f"/api/suggestions/{suggestion_id}").status_code == 403


def test_suggestions_must_start_from_the_latest_version(people, document_id):
    save(people["sara"], document_id, note_document("Newer"), 1)
    assert suggest(people["lina"], document_id, base_version=1).status_code == 409


def test_empty_or_invalid_suggestions_are_refused(people, document_id):
    image = {"type": "doc", "content": [{"type": "image"}]}

    unchanged = suggest(people["lina"], document_id, content=ORIGINAL)
    assert unchanged.json()["error"]["code"] == "no_changes"
    assert suggest(people["lina"], document_id, content=image).status_code == 422
    assert suggest(people["lina"], document_id, note="x" * 501).status_code == 422
    assert list_for(people["sara"], document_id).json() == []
