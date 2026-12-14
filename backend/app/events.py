"""Sends shop activity to Kafka. A Kafka outage must never break shopping."""

import json
import logging
import threading
import time

from kafka import KafkaProducer

TOPIC = "shop-events"
log = logging.getLogger(__name__)


class KafkaPublisher:
    def __init__(self, bootstrap: str):
        self.bootstrap = bootstrap
        self.producer = None
        self.retry_at = 0.0
        self.lock = threading.Lock()
        if bootstrap:
            threading.Thread(target=self._warm_up, daemon=True).start()

    def _warm_up(self):
        # Connect and learn about the topic before the first event.
        # Kafka outages after this are buffered for about two minutes instead of dropped.
        while True:
            try:
                producer = self._connect()
                if producer is not None:
                    producer.partitions_for(TOPIC)
                    return
            except Exception:
                log.warning("Kafka not reachable yet")
            time.sleep(5)

    def _connect(self):
        with self.lock:
            if self.producer is None and time.monotonic() >= self.retry_at:
                self.retry_at = time.monotonic() + 30
                self.producer = KafkaProducer(
                    bootstrap_servers=self.bootstrap,
                    value_serializer=lambda v: json.dumps(v).encode(),
                    key_serializer=str.encode,
                    acks="all",
                    max_block_ms=2000,
                )
            return self.producer

    def publish(self, record: dict) -> None:
        if not self.bootstrap:
            return
        try:
            producer = self._connect()
            if producer is None:
                log.warning("Kafka unavailable, event dropped")
                return
            producer.send(TOPIC, key=record["product_id"], value=record)
        except Exception:
            log.warning("Kafka unavailable, event dropped", exc_info=True)
