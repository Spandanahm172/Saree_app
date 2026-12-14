"""Saree API. The only thing the app talks to: it never reaches MongoDB or Kafka directly."""

import mimetypes
import os
import secrets
import time
import uuid
from collections import defaultdict, deque
from datetime import datetime, timezone
from typing import Literal

from fastapi import BackgroundTasks, Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field
from pymongo import MongoClient

from .events import KafkaPublisher
from .orders import Order, place_order


class Event(BaseModel):
    """Anonymous shop activity. No names, emails, phone numbers or addresses."""

    model_config = ConfigDict(extra="forbid")
    type: Literal["view", "wishlist_add", "bag_add"]
    product_id: str = Field(pattern=r"^[A-Za-z0-9_-]{1,40}$")


class ProductUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    image_url: str | None = Field(None, pattern=r"^https://\S+$", max_length=2000)
    price: int | None = Field(None, gt=0)
    stock: int | None = Field(None, ge=0)
    is_active: bool | None = None


class RateLimit:
    """Per-address request limit, held in memory (enough for a single API server)."""

    def __init__(self, per_minute: int):
        self.per_minute = per_minute
        self.hits: dict[str, deque] = defaultdict(deque)

    def __call__(self, request: Request):
        now = time.monotonic()
        if len(self.hits) > 10_000:
            self.hits.clear()
        hits = self.hits[request.client.host if request.client else "unknown"]
        while hits and now - hits[0] > 60:
            hits.popleft()
        if len(hits) >= self.per_minute:
            raise HTTPException(429, "Too many requests")
        hits.append(now)


def public_view(doc: dict) -> dict:
    product = {k: v for k, v in doc.items() if k not in ("_id", "image_credit_url")}
    product["id"] = doc["_id"]
    # A credit belongs to one photo. If the link was changed, don't show the old name.
    if doc.get("image_credit_url") != doc.get("image_url"):
        product["image_credit"] = None
    return product


def create_app(db=None, publisher=None, admin_key: str | None = None, origins: str | None = None) -> FastAPI:
    if db is None:
        db = MongoClient(os.environ["MONGO_URL"], serverSelectionTimeoutMS=5000)[os.getenv("MONGO_DB", "saree")]
    publisher = publisher or KafkaPublisher(os.getenv("KAFKA_BOOTSTRAP", ""))
    admin_key = os.getenv("ADMIN_KEY", "") if admin_key is None else admin_key
    origins = os.getenv("CORS_ORIGINS", "http://localhost:8081") if origins is None else origins

    app = FastAPI(title="Saree API", docs_url=None, redoc_url=None, openapi_url=None)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[o.strip() for o in origins.split(",") if o.strip()],
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
    )
    read_limit = Depends(RateLimit(120))
    event_limit = Depends(RateLimit(60))
    admin_limit = Depends(RateLimit(10))
    order_limit = Depends(RateLimit(10))

    # Product photos kept on this machine until they move to S3.
    image_dir = os.getenv("IMAGE_DIR", "")
    if os.path.isdir(image_dir):
        mimetypes.add_type("image/avif", ".avif")
        mimetypes.add_type("image/webp", ".webp")
        app.mount("/images", StaticFiles(directory=image_dir), name="images")

    @app.get("/health")
    def health():
        db.command("ping")
        return {"ok": True}

    @app.get("/products", dependencies=[read_limit])
    def products():
        return [public_view(d) for d in db.product.find({"is_active": True}).sort("_id", 1)]

    @app.post("/events", status_code=202, dependencies=[event_limit])
    def events(event: Event, background: BackgroundTasks):
        if not db.product.find_one({"_id": event.product_id, "is_active": True}, {"_id": 1}):
            raise HTTPException(404, "Unknown product")
        record = {
            "event_id": str(uuid.uuid4()),
            "occurred_at": datetime.now(timezone.utc).isoformat(),
            **event.model_dump(),
        }
        background.add_task(publisher.publish, record)
        return {"accepted": True}

    def require_admin(x_admin_key: str = Header("")):
        # Short keys are refused so a forgotten placeholder never opens the shop up.
        if len(admin_key) < 32 or not secrets.compare_digest(x_admin_key.encode(), admin_key.encode()):
            raise HTTPException(401, "Not allowed")

    @app.post("/orders", status_code=201, dependencies=[order_limit])
    def orders(order: Order, background: BackgroundTasks):
        result, records = place_order(db, order)
        for record in records:
            background.add_task(publisher.publish, record)
        return result

    @app.get("/admin/orders", dependencies=[admin_limit, Depends(require_admin)])
    def list_orders():
        return list(db.orders.find({}, {"_id": 0}).sort("created_at", -1).limit(100))

    @app.patch("/admin/products/{product_id}", dependencies=[admin_limit, Depends(require_admin)])
    def update_product(product_id: str, update: ProductUpdate):
        changes = update.model_dump(exclude_none=True)
        if not changes:
            raise HTTPException(422, "Nothing to change")
        if not db.product.update_one({"_id": product_id}, {"$set": changes}).matched_count:
            raise HTTPException(404, "Unknown product")
        return public_view(db.product.find_one({"_id": product_id}))

    return app
