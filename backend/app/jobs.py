"""python -m app.jobs seed      add the sample sarees (never overwrites your edits)
python -m app.jobs snapshot  copy the whole product collection to S3"""

import json
import os
import sys
from pathlib import Path

from pymongo import MongoClient

from .storage import Storage, day

SAMPLES = Path(os.getenv("SAMPLES", Path(__file__).resolve().parents[2] / "data" / "products.json"))


def seed(db, path: Path = SAMPLES) -> int:
    added = 0
    for product in json.loads(path.read_text(encoding="utf-8")):
        product_id = product.pop("id")
        product["image_credit_url"] = product["image_url"]
        result = db.product.update_one({"_id": product_id}, {"$setOnInsert": product}, upsert=True)
        added += result.upserted_id is not None
    return added


def snapshot(db, storage: Storage) -> int:
    rows = [{**d, "id": d.pop("_id"), "snapshot_date": day()} for d in db.product.find()]
    storage.write_lines(f"snapshots/product/dt={day()}/products.jsonl", rows)
    return len(rows)


if __name__ == "__main__":
    database = MongoClient(os.environ["MONGO_URL"])[os.getenv("MONGO_DB", "saree")]
    if sys.argv[1:] == ["seed"]:
        print(f"Added {seed(database)} sarees")
    elif sys.argv[1:] == ["snapshot"]:
        print(f"Saved {snapshot(database, Storage())} sarees")
    else:
        sys.exit(__doc__)
