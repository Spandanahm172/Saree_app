"""Where history is kept: an S3 bucket when S3_BUCKET is set, otherwise a local folder."""

import json
import os
from datetime import datetime, timezone
from pathlib import Path


class Storage:
    def __init__(self, bucket: str | None = None, folder: str | None = None):
        self.bucket = os.getenv("S3_BUCKET", "") if bucket is None else bucket
        self.folder = Path(folder or os.getenv("LOCAL_STORAGE", "local-s3"))
        self.s3 = None
        if self.bucket:
            import boto3

            # Credentials come from the server's IAM role, so none are stored in files.
            self.s3 = boto3.client("s3")

    def write_lines(self, key: str, rows: list[dict]) -> None:
        body = "".join(json.dumps(r, default=str) + "\n" for r in rows).encode()
        if self.s3:
            self.s3.put_object(Bucket=self.bucket, Key=key, Body=body, ServerSideEncryption="AES256")
        else:
            path = self.folder / key
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(body)


def day() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")
