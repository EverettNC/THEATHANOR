"""Deterministic integrity checks for externally supplied being contracts.

Integrity proves that bytes represented by a contract have not changed.  It
does not establish trust, confer authority, or fill in identity information.
"""

from __future__ import annotations

import hashlib
import hmac
import json
from collections.abc import Mapping
from typing import Any


FINGERPRINT_ALGORITHM = "sha256"
SIGNATURE_ALGORITHM = "hmac-sha256"
INTEGRITY_FIELD = "integrity"


class IntegrityError(ValueError):
    """A contract is malformed or failed an integrity check."""


def canonical_serialize(contract: Mapping[str, Any]) -> bytes:
    """Serialize a JSON contract deterministically as UTF-8.

    Object keys are sorted, insignificant whitespace is removed, Unicode is
    preserved, and non-finite numbers are rejected because they are not JSON.
    Arrays retain their declared order: reordering capabilities, permissions,
    or other declarations is a contract change.
    """
    if not isinstance(contract, Mapping):
        raise TypeError("contract must be a mapping")
    try:
        text = json.dumps(
            dict(contract),
            ensure_ascii=False,
            sort_keys=True,
            separators=(",", ":"),
            allow_nan=False,
        )
    except (TypeError, ValueError) as error:
        raise IntegrityError(f"Contract is not canonical JSON: {error}") from error
    return text.encode("utf-8")


def fingerprint(contract: Mapping[str, Any]) -> str:
    """Return a self-describing SHA-256 fingerprint."""
    digest = hashlib.sha256(canonical_serialize(contract)).hexdigest()
    return f"{FINGERPRINT_ALGORITHM}:{digest}"


def _key_bytes(key: bytes | bytearray | memoryview) -> bytes:
    if not isinstance(key, (bytes, bytearray, memoryview)):
        raise TypeError("HMAC key must be bytes-like")
    value = bytes(key)
    if not value:
        raise ValueError("HMAC key must not be empty")
    return value


def sign(contract: Mapping[str, Any], key: bytes | bytearray | memoryview) -> str:
    """Return a self-describing HMAC-SHA-256 signature."""
    digest = hmac.new(_key_bytes(key), canonical_serialize(contract), hashlib.sha256).hexdigest()
    return f"{SIGNATURE_ALGORITHM}:{digest}"


def verify_fingerprint(contract: Mapping[str, Any], expected: str) -> bool:
    """Constant-time comparison of a contract and expected fingerprint."""
    if not isinstance(expected, str) or not expected.startswith(FINGERPRINT_ALGORITHM + ":"):
        return False
    return hmac.compare_digest(fingerprint(contract), expected)


def verify_signature(
    contract: Mapping[str, Any],
    expected: str,
    key: bytes | bytearray | memoryview,
) -> bool:
    """Constant-time comparison of a contract and expected HMAC signature."""
    if not isinstance(expected, str) or not expected.startswith(SIGNATURE_ALGORITHM + ":"):
        return False
    return hmac.compare_digest(sign(contract, key), expected)


def seal(
    contract: Mapping[str, Any],
    key: bytes | bytearray | memoryview | None = None,
) -> dict[str, Any]:
    """Copy a contract and attach integrity metadata.

    The contract must not already contain an ``integrity`` member, preventing
    accidental replacement of evidence supplied by its owner.
    """
    if not isinstance(contract, Mapping):
        raise TypeError("contract must be a mapping")
    if INTEGRITY_FIELD in contract:
        raise IntegrityError("Contract already contains integrity metadata")
    payload = dict(contract)
    metadata = {"fingerprint": fingerprint(payload)}
    if key is not None:
        metadata["signature"] = sign(payload, key)
    sealed = dict(payload)
    sealed[INTEGRITY_FIELD] = metadata
    return sealed


def verify(
    sealed_contract: Mapping[str, Any],
    key: bytes | bytearray | memoryview | None = None,
    *,
    require_signature: bool = False,
) -> dict[str, Any]:
    """Verify and return a copy of the exact declared contract payload.

    No defaults, identifiers, names, or identity claims are added.  Callers
    may pass the returned payload to normal manifest validation only after this
    check succeeds.
    """
    if not isinstance(sealed_contract, Mapping):
        raise TypeError("sealed_contract must be a mapping")
    metadata = sealed_contract.get(INTEGRITY_FIELD)
    if not isinstance(metadata, Mapping):
        raise IntegrityError("Contract has no valid integrity metadata")
    allowed = {"fingerprint", "signature"}
    unknown = set(metadata) - allowed
    if unknown:
        raise IntegrityError(f"Unknown integrity metadata: {', '.join(sorted(map(str, unknown)))}")
    payload = dict(sealed_contract)
    del payload[INTEGRITY_FIELD]
    expected_fingerprint = metadata.get("fingerprint")
    if not verify_fingerprint(payload, expected_fingerprint):
        raise IntegrityError("Contract fingerprint verification failed")
    signature = metadata.get("signature")
    if signature is None:
        if require_signature:
            raise IntegrityError("Contract signature is required")
    else:
        if key is None:
            raise IntegrityError("An HMAC key is required to verify the contract signature")
        if not verify_signature(payload, signature, key):
            raise IntegrityError("Contract signature verification failed")
    return payload


# Descriptive aliases for callers that prefer explicit operation names.
sha256_fingerprint = fingerprint
hmac_signature = sign
seal_contract = seal
verify_contract = verify
