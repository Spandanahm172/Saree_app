"""Copies events from Kafka to S3 in batches. Run with: python -m app.sink"""

import json
import logging
import os
import time
import uuid

from kafka import KafkaConsumer

from .events import TOPIC
from .storage import Storage, day

log = logging.getLogger(__name__)


def event_key() -> str:
    return f"events/dt={day()}/{uuid.uuid4()}.jsonl"


def flush(consumer, storage: Storage, batch: list[dict]) -> None:
    """Save first, then tell Kafka. A crash in between repeats events but never loses them."""
    if batch:
        storage.write_lines(event_key(), batch)
        log.info("saved %d events", len(batch))
        batch.clear()
    consumer.commit()


def main() -> None:
    logging.basicConfig(level=logging.INFO)
    every = int(os.getenv("FLUSH_SECONDS", "60"))
    consumer = KafkaConsumer(
        TOPIC,
        bootstrap_servers=os.environ["KAFKA_BOOTSTRAP"],
        group_id="s3-sink",
        enable_auto_commit=False,
        auto_offset_reset="earliest",
        value_deserializer=lambda v: json.loads(v),
    )
    storage, batch, last = Storage(), [], time.monotonic()
    while True:
        for records in consumer.poll(timeout_ms=1000).values():
            batch.extend(r.value for r in records)
        if batch and (len(batch) >= 500 or time.monotonic() - last >= every):
            flush(consumer, storage, batch)
            last = time.monotonic()
        elif not batch:
            last = time.monotonic()


if __name__ == "__main__":
    main()
