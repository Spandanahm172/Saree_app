import json

import mongomock
import pytest
from fastapi.testclient import TestClient

from app.jobs import seed, snapshot
from app.main import create_app
from app.sink import flush
from app.storage import Storage

KEY = "k" * 40


class Recorder:
    def __init__(self):
        self.sent = []

    def publish(self, record):
        self.sent.append(record)


@pytest.fixture
def db():
    database = mongomock.MongoClient().saree
    seed(database)
    return database


@pytest.fixture
def publisher():
    return Recorder()


@pytest.fixture
def client(db, publisher):
    return TestClient(create_app(db=db, publisher=publisher, admin_key=KEY, origins="http://localhost:8081"))


def test_seeding_again_keeps_edits(db):
    db.product.update_one({"_id": "SAR001"}, {"$set": {"price": 5}})
    assert seed(db) == 0
    assert db.product.find_one({"_id": "SAR001"})["price"] == 5


def test_hidden_sarees_are_not_listed(db, client):
    db.product.update_one({"_id": "SAR004"}, {"$set": {"is_active": False}})
    listed = client.get("/products").json()
    assert len(listed) == 17
    assert "SAR004" not in [p["id"] for p in listed]
    assert "_id" not in listed[0]


def test_new_image_link_is_served_without_the_old_credit(db, client):
    db.product.update_one({"_id": "SAR002"}, {"$set": {"image_url": "https://example.com/new.jpg"}})
    product = next(p for p in client.get("/products").json() if p["id"] == "SAR002")
    assert product["image_url"] == "https://example.com/new.jpg"
    assert product["image_credit"] is None


@pytest.mark.parametrize("key", ["", "wrong", KEY + "x"])
def test_admin_needs_the_key(client, key):
    response = client.patch("/admin/products/SAR001", json={"price": 1}, headers={"X-Admin-Key": key})
    assert response.status_code == 401


def test_admin_is_closed_when_no_key_is_set(db, publisher):
    client = TestClient(create_app(db=db, publisher=publisher, admin_key=""))
    assert client.patch("/admin/products/SAR001", json={"price": 1}).status_code == 401


def test_admin_can_change_the_photo(client):
    ok = client.patch("/admin/products/SAR001", json={"image_url": "https://example.com/a.jpg"}, headers={"X-Admin-Key": KEY})
    assert ok.json()["image_url"] == "https://example.com/a.jpg"
    for bad in [{"image_url": "http://example.com/a.jpg"}, {"price": -1}, {"name": "x"}]:
        assert client.patch("/admin/products/SAR001", json=bad, headers={"X-Admin-Key": KEY}).status_code == 422


def test_only_well_formed_events_are_published(client, publisher):
    assert client.post("/events", json={"type": "view", "product_id": "SAR001"}).status_code == 202
    assert client.post("/events", json={"type": "view", "product_id": "NOPE"}).status_code == 404
    assert client.post("/events", json={"type": "hack", "product_id": "SAR001"}).status_code == 422
    assert client.post("/events", json={"type": "view", "product_id": "SAR001", "email": "a@b.c"}).status_code == 422
    assert client.post("/events", json={"type": "view", "product_id": {"$ne": ""}}).status_code == 422
    assert [e["product_id"] for e in publisher.sent] == ["SAR001"]


def test_requests_are_limited(client):
    codes = [client.get("/products").status_code for _ in range(121)]
    assert codes[-1] == 429


def test_events_are_saved_before_kafka_is_told(tmp_path):
    calls = []

    class Consumer:
        def commit(self):
            calls.append(len(list(tmp_path.rglob("*.jsonl"))))

    batch = [{"event_id": "1", "type": "view", "product_id": "SAR001"}]
    flush(Consumer(), Storage(bucket="", folder=tmp_path), batch)
    assert calls == [1]
    assert batch == []
    [saved] = tmp_path.rglob("*.jsonl")
    assert json.loads(saved.read_text())["product_id"] == "SAR001"


def test_snapshot_writes_every_saree(db, tmp_path):
    assert snapshot(db, Storage(bucket="", folder=tmp_path)) == 18
    [saved] = tmp_path.rglob("products.jsonl")
    assert len(saved.read_text(encoding="utf-8").splitlines()) == 18


def order(**changes):
    body = {
        "request_id": "r" * 32,
        "customer": {"name": "Test Person", "phone": "9000000000", "address": "1 Sample Street, Area",
                     "city": "Mysuru", "state": "Karnataka", "pincode": "570001"},
        "items": [{"product_id": "SAR001", "quantity": 2}],
        "expected_total": 19998,
    }
    body.update(changes)
    return body


def stock(db, product_id):
    return db.product.find_one({"_id": product_id})["stock"]


def test_order_reserves_stock_once_and_keeps_personal_data_out_of_events(db, client, publisher):
    first = client.post("/orders", json=order())
    again = client.post("/orders", json=order())
    assert first.status_code == 201
    assert again.json() == first.json()
    assert stock(db, "SAR001") == 6
    assert db.orders.count_documents({}) == 1
    [event] = publisher.sent
    assert set(event) == {"event_id", "occurred_at", "type", "product_id", "quantity"}


def test_the_server_sets_the_price(db, client):
    assert client.post("/orders", json=order(expected_total=2)).status_code == 409
    assert stock(db, "SAR001") == 8


def test_a_short_stocked_order_changes_nothing(db, client):
    items = [{"product_id": "SAR001", "quantity": 1}, {"product_id": "SAR008", "quantity": 3}]
    assert client.post("/orders", json=order(items=items, expected_total=9999 + 3 * 11499)).status_code == 409
    assert (stock(db, "SAR001"), stock(db, "SAR008")) == (8, 2)
    assert db.orders.count_documents({}) == 0


@pytest.mark.parametrize("bad", [
    {"items": []},
    {"items": [{"product_id": "SAR001", "quantity": -1}]},
    {"customer": {"name": "A"}},
])
def test_bad_orders_are_refused(client, bad):
    assert client.post("/orders", json=order(**bad)).status_code == 422


def test_only_the_admin_can_list_orders(client):
    client.post("/orders", json=order())
    assert client.get("/admin/orders").status_code == 401
    assert len(client.get("/admin/orders", headers={"X-Admin-Key": KEY}).json()) == 1
