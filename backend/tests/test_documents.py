import pytest

FORMATTED = {
    "type": "doc",
    "content": [
        {
            "type": "heading",
            "attrs": {"level": 1},
            "content": [{"type": "text", "text": "Launch plan"}],
        },
        {
            "type": "paragraph",
            "content": [
                {"type": "text", "text": "Ship ", "marks": [{"type": "bold"}]},
                {
                    "type": "text",
                    "text": "carefully",
                    "marks": [{"type": "italic"}, {"type": "underline"}],
                },
                {"type": "hardBreak"},
                {"type": "text", "text": "کراچی 🚀"},
            ],
        },
        {
            "type": "orderedList",
            "attrs": {"start": 3},
            "content": [
                {
                    "type": "listItem",
                    "content": [
                        {"type": "paragraph", "content": [{"type": "text", "text": "One"}]},
                        {
                            "type": "bulletList",
                            "content": [
                                {
                                    "type": "listItem",
                                    "content": [
                                        {
                                            "type": "paragraph",
                                            "content": [{"type": "text", "text": "Nested"}],
                                        }
                                    ],
                                }
                            ],
                        },
                    ],
                }
            ],
        },
    ],
}


def create(client, title="Plan"):
    response = client.post("/api/documents", json={"title": title})
    assert response.status_code == 201
    return response.json()


def save(client, document_id, content, base_version):
    return client.put(
        f"/api/documents/{document_id}/content",
        json={"content": content, "base_version": base_version},
    )


def test_formatting_survives_save_and_reopen(sign_in):
    sara = sign_in("sara")
    document = create(sara)

    assert save(sara, document["id"], FORMATTED, 1).json()["version"] == 2

    reopened = sara.get(f"/api/documents/{document['id']}").json()
    assert reopened["content"] == FORMATTED
    assert reopened["version"] == 2


def test_rename_cleans_the_title(sign_in):
    sara = sign_in("sara")
    path = f"/api/documents/{create(sara)['id']}"

    assert sara.patch(path, json={"title": "  Q1   plan "}).json()["title"] == "Q1 plan"
    assert sara.patch(path, json={"title": " "}).json()["title"] == "Untitled document"
    assert sara.patch(path, json={"title": "x" * 201}).status_code == 422


def test_old_version_cannot_overwrite_newer_work(sign_in):
    first_tab, second_tab = sign_in("sara"), sign_in("sara")
    document_id = create(first_tab)["id"]
    newer = {"type": "doc", "content": [{"type": "paragraph"}, {"type": "paragraph"}]}

    assert save(first_tab, document_id, newer, 1).status_code == 200
    stale = save(second_tab, document_id, FORMATTED, 1)

    assert stale.status_code == 409
    assert stale.json()["error"]["code"] == "version_conflict"
    current = first_tab.get(f"/api/documents/{document_id}").json()
    assert current["content"] == newer
    assert current["version"] == 2


def test_retry_after_a_lost_reply_is_not_a_conflict(sign_in):
    sara = sign_in("sara")
    document_id = create(sara)["id"]
    save(sara, document_id, FORMATTED, 1)

    retry = save(sara, document_id, FORMATTED, 1)

    assert retry.status_code == 200
    assert retry.json()["version"] == 2


def test_other_users_cannot_reach_a_private_document(sign_in):
    sara, omar = sign_in("sara"), sign_in("omar")
    document_id = create(sara)["id"]
    path = f"/api/documents/{document_id}"

    assert omar.get(path).status_code == 404
    assert omar.patch(path, json={"title": "Mine"}).status_code == 404
    assert save(omar, document_id, FORMATTED, 1).status_code == 404
    assert omar.delete(path).status_code == 404
    assert omar.get("/api/documents").json()["owned"] == []
    assert sara.get(path).json()["title"] == "Plan"


def test_signed_out_visitors_get_nothing(sign_in):
    sara = sign_in("sara")
    path = f"/api/documents/{create(sara)['id']}"
    sara.post("/api/auth/logout")

    assert sara.get("/api/documents").status_code == 401
    assert sara.get(path).status_code == 401


def test_delete_removes_the_document(sign_in):
    sara = sign_in("sara")
    path = f"/api/documents/{create(sara)['id']}"

    assert sara.delete(path).status_code == 204
    assert sara.get(path).status_code == 404


@pytest.mark.parametrize(
    "block",
    [
        {"type": "image", "attrs": {"src": "https://example.com/x.png"}},
        {"type": "heading", "attrs": {"level": 6}},
        {"type": "bulletList", "content": [{"type": "paragraph"}]},
        "just text",
    ],
)
def test_unsupported_content_is_refused(sign_in, block):
    sara = sign_in("sara")
    document_id = create(sara)["id"]

    response = save(sara, document_id, {"type": "doc", "content": [block]}, 1)

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "invalid_content"
    assert sara.get(f"/api/documents/{document_id}").json()["version"] == 1


def test_unknown_marks_and_attributes_are_removed(sign_in):
    sara = sign_in("sara")
    document_id = create(sara)["id"]
    text = {
        "type": "text",
        "text": "Hi\x00",
        "marks": [{"type": "link", "attrs": {"href": "javascript:alert(1)"}}],
    }
    paragraph = {"type": "paragraph", "attrs": {"onclick": "x"}, "content": [text]}
    save(sara, document_id, {"type": "doc", "content": [paragraph]}, 1)

    saved = sara.get(f"/api/documents/{document_id}").json()["content"]
    assert saved["content"] == [
        {"type": "paragraph", "content": [{"type": "text", "text": "Hi"}]}
    ]


def test_oversized_document_is_refused(sign_in):
    sara = sign_in("sara")
    document_id = create(sara)["id"]
    text = {"type": "text", "text": "a" * 1_000_001}
    content = {"type": "doc", "content": [{"type": "paragraph", "content": [text]}]}

    assert save(sara, document_id, content, 1).status_code == 422
