"""Redact structured telemetry with per-batch pseudonyms."""
from collections import Counter
import re

EMAIL = re.compile(r"[\w.+-]+@[\w.-]+\.[\w-]+")
BEARER = re.compile(r"(?i)\bbearer\s+[^\s,;]+")
SECRET = {"password", "authorization", "apikey", "cookie", "setcookie",
          "token", "accesstoken", "refreshtoken", "secret", "clientsecret"}
IDENTITY = {"email", "userid", "username", "ip", "clientip"}


def run(data):
    aliases = {}
    counts = Counter()

    def alias(value):
        counts["identity"] += 1
        return aliases.setdefault(str(value), f"[ID-{len(aliases)+1:04}]")

    def mask(match):
        counts["bearer"] += 1
        return "[CREDENTIAL]"

    def visit(value, key=""):
        field = re.sub("[^a-z0-9]", "", key.lower())
        if field in SECRET:
            counts["secret"] += 1
            return "[REDACTED]"
        if isinstance(value, list):
            return [visit(item, key) for item in value]
        if field in IDENTITY and value is not None:
            return alias(value)
        if isinstance(value, dict):
            return {k: visit(v, k) for k, v in value.items()}
        if isinstance(value, str):
            return EMAIL.sub(lambda m: alias(m.group()), BEARER.sub(mask, value))
        return value

    return {"events": visit(data), "counts": dict(counts)}
