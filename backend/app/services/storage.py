"""Fotoğrafların S3 veya yerel diskte saklanması."""
from pathlib import Path
import shutil

from ..config import settings


class LocalStorage:
    def __init__(self, root: str):
        self.root = Path(root)

    def save(self, key: str, data: bytes):
        path = self.root / key
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)

    def url(self, key: str) -> str:
        return f"{settings.public_url}/dev-files/{key}"

    def delete(self, key: str):
        (self.root / key).unlink(missing_ok=True)

    def delete_prefix(self, prefix: str):
        path = self.root / prefix
        if path.exists():
            shutil.rmtree(path)


class S3Storage:
    def __init__(self, bucket: str, region: str):
        import boto3
        from botocore.config import Config

        self.bucket = bucket
        self.client = boto3.client("s3", region_name=region,
                                   config=Config(signature_version="s3v4"))

    def save(self, key: str, data: bytes):
        self.client.put_object(Bucket=self.bucket, Key=key, Body=data,
                               ContentType="image/jpeg", ServerSideEncryption="AES256")

    def url(self, key: str) -> str:
        return self.client.generate_presigned_url(
            "get_object", Params={"Bucket": self.bucket, "Key": key}, ExpiresIn=900)

    def delete(self, key: str):
        self.client.delete_object(Bucket=self.bucket, Key=key)

    def delete_prefix(self, prefix: str):
        pages = self.client.get_paginator("list_objects_v2").paginate(
            Bucket=self.bucket, Prefix=prefix)
        for page in pages:
            objects = [{"Key": o["Key"]} for o in page.get("Contents", [])]
            if objects:
                result = self.client.delete_objects(Bucket=self.bucket,
                                                    Delete={"Objects": objects})
                if result.get("Errors"):
                    raise RuntimeError("S3 nesneleri silinemedi")


_storage = None


def get_storage():
    global _storage
    if _storage is None:
        _storage = (S3Storage(settings.s3_bucket, settings.aws_region)
                    if settings.storage == "s3" else LocalStorage(settings.local_dir))
    return _storage
