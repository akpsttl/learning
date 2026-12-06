"""CRUD test suite for the /api/items API."""

ITEMS_URL = "/api/items"


def test_post_create_item_returns_201(client):
    payload = {"title": "Sample Task", "description": "Optional details"}
    resp = client.post(ITEMS_URL, json=payload)
    assert resp.status_code == 201
    body = resp.json()
    assert body["title"] == "Sample Task"
    assert body["description"] == "Optional details"
    assert body["is_completed"] is False
    assert isinstance(body["id"], int)
    assert body["created_at"].endswith("Z")


def test_post_create_item_without_description_defaults_to_null(client):
    resp = client.post(ITEMS_URL, json={"title": "No description"})
    assert resp.status_code == 201
    assert resp.json()["description"] is None


def test_post_invalid_payload_returns_422(client):
    # Missing required "title"
    assert client.post(ITEMS_URL, json={"description": "no title"}).status_code == 422
    # Wrong type for "title"
    assert client.post(ITEMS_URL, json={"title": 123}).status_code == 422
    # Empty JSON body
    assert client.post(ITEMS_URL, json={}).status_code == 422


def test_get_list_contains_created_item(client):
    created = client.post(ITEMS_URL, json={"title": "Listed item"}).json()
    resp = client.get(ITEMS_URL)
    assert resp.status_code == 200
    items = resp.json()
    assert isinstance(items, list)
    assert created["id"] in [i["id"] for i in items]
    assert any(i["title"] == "Listed item" for i in items)


def test_get_item_by_id_returns_200(client):
    created = client.post(ITEMS_URL, json={"title": "Find me"}).json()
    resp = client.get(f"{ITEMS_URL}/{created['id']}")
    assert resp.status_code == 200
    assert resp.json()["title"] == "Find me"


def test_get_missing_item_returns_404(client):
    resp = client.get(f"{ITEMS_URL}/99999")
    assert resp.status_code == 404
    assert resp.json()["detail"] == "Item not found"


def test_put_updates_fields(client):
    created = client.post(ITEMS_URL, json={"title": "Original", "description": "orig"}).json()
    item_id = created["id"]

    resp = client.put(f"{ITEMS_URL}/{item_id}", json={"title": "Updated", "is_completed": True})
    assert resp.status_code == 200
    body = resp.json()
    assert body["title"] == "Updated"
    assert body["is_completed"] is True
    assert body["description"] == "orig"  # Unspecified fields unchanged
    assert body["id"] == item_id

    # Partial update of a single field
    resp2 = client.put(f"{ITEMS_URL}/{item_id}", json={"description": "new desc"})
    assert resp2.status_code == 200
    body2 = resp2.json()
    assert body2["description"] == "new desc"
    assert body2["title"] == "Updated"
    assert body2["is_completed"] is True


def test_put_missing_item_returns_404(client):
    resp = client.put(f"{ITEMS_URL}/99999", json={"title": "ghost"})
    assert resp.status_code == 404
    assert resp.json()["detail"] == "Item not found"


def test_put_invalid_payload_returns_422(client):
    created = client.post(ITEMS_URL, json={"title": "Valid"}).json()
    resp = client.put(f"{ITEMS_URL}/{created['id']}", json={"is_completed": "not-a-bool"})
    assert resp.status_code == 422


def test_delete_item_returns_message_then_404(client):
    created = client.post(ITEMS_URL, json={"title": "Doomed"}).json()
    item_id = created["id"]

    resp = client.delete(f"{ITEMS_URL}/{item_id}")
    assert resp.status_code == 200
    assert resp.json() == {"message": "Deleted"}

    # Item is really gone
    assert client.get(f"{ITEMS_URL}/{item_id}").status_code == 404


def test_delete_missing_item_returns_404(client):
    resp = client.delete(f"{ITEMS_URL}/99999")
    assert resp.status_code == 404
    assert resp.json()["detail"] == "Item not found"


def test_full_crud_flow(client):
    """End-to-end: create -> read -> update -> verify -> delete -> verify 404."""
    created = client.post(ITEMS_URL, json={"title": "Flow", "description": "d"}).json()
    item_id = created["id"]

    assert client.get(f"{ITEMS_URL}/{item_id}").status_code == 200

    updated = client.put(f"{ITEMS_URL}/{item_id}", json={"title": "Flow v2"}).json()
    assert updated["title"] == "Flow v2"

    assert client.delete(f"{ITEMS_URL}/{item_id}").status_code == 200
    assert client.get(f"{ITEMS_URL}/{item_id}").status_code == 404
