"""Test orders: saved and stock reserved, no payment taken.

Names, phone numbers and addresses stay in MongoDB. Only product ids and quantities go to Kafka.
"""

import secrets
import uuid
from datetime import datetime, timezone

from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field
from pymongo.errors import DuplicateKeyError


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Customer(Strict):
    name: str = Field(min_length=2, max_length=80)
    phone: str = Field(pattern=r"^[6-9][0-9]{9}$")
    address: str = Field(min_length=10, max_length=300)
    city: str = Field(min_length=2, max_length=60)
    state: str = Field(min_length=2, max_length=60)
    pincode: str = Field(pattern=r"^[1-9][0-9]{5}$")


class Item(Strict):
    product_id: str = Field(pattern=r"^[A-Za-z0-9_-]{1,40}$")
    quantity: int = Field(ge=1, le=5)


class Order(Strict):
    # Chosen by the app once per checkout, so a double tap can't order twice.
    request_id: str = Field(pattern=r"^[A-Za-z0-9-]{20,64}$")
    customer: Customer
    items: list[Item] = Field(min_length=1, max_length=20)
    expected_total: int = Field(gt=0)


def receipt(doc: dict) -> dict:
    return {"order_number": doc["order_number"], "total": doc["total"]}


def release(db, lines: list[dict]) -> None:
    for line in lines:
        db.product.update_one({"_id": line["product_id"]}, {"$inc": {"stock": line["quantity"]}})


def place_order(db, order: Order) -> tuple[dict, list[dict]]:
    """Returns the receipt and the events to publish (none for a repeated request)."""
    existing = db.orders.find_one({"_id": order.request_id})
    if existing:
        if existing["status"] != "placed":
            raise HTTPException(409, "This order is still being processed")
        return receipt(existing), []

    ids = [i.product_id for i in order.items]
    if len(set(ids)) != len(ids):
        raise HTTPException(422, "Each saree may appear once")
    products = {p["_id"]: p for p in db.product.find({"_id": {"$in": ids}, "is_active": True})}
    if len(products) != len(ids):
        raise HTTPException(409, "A saree in your bag is no longer available")

    # Prices come from the database. The app's total is only used to spot a price change.
    lines = [
        {"product_id": i.product_id, "name": products[i.product_id]["name"],
         "price": products[i.product_id]["price"], "quantity": i.quantity}
        for i in order.items
    ]
    total = sum(line["price"] * line["quantity"] for line in lines)
    if total != order.expected_total:
        raise HTTPException(409, "Prices have changed. Please check your bag again")

    doc = {
        "_id": order.request_id,
        "order_number": "AARA-" + secrets.token_hex(4).upper(),
        "status": "pending",
        "payment": "none (test order)",
        "customer": order.customer.model_dump(),
        "items": lines,
        "total": total,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    try:
        db.orders.insert_one(doc)
    except DuplicateKeyError:
        raise HTTPException(409, "This order is still being processed")

    reserved = []
    try:
        for line in lines:
            taken = db.product.update_one(
                {"_id": line["product_id"], "is_active": True, "stock": {"$gte": line["quantity"]}},
                {"$inc": {"stock": -line["quantity"]}},
            )
            if not taken.modified_count:
                raise HTTPException(409, f"Not enough stock of {line['name']}")
            reserved.append(line)
        db.orders.update_one({"_id": order.request_id}, {"$set": {"status": "placed"}})
    except Exception:
        release(db, reserved)
        db.orders.delete_one({"_id": order.request_id})
        raise

    events = [
        {"event_id": str(uuid.uuid4()), "occurred_at": doc["created_at"], "type": "order_placed",
         "product_id": line["product_id"], "quantity": line["quantity"]}
        for line in lines
    ]
    return receipt(doc), events
