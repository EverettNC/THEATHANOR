import math
import unittest

from harness.integrity import (
    IntegrityError,
    canonical_serialize,
    fingerprint,
    seal,
    sign,
    verify,
    verify_fingerprint,
    verify_signature,
)


class IntegrityTests(unittest.TestCase):
    def contract(self):
        return {
            "manifest_version": 1,
            "identity": "Sovereign anonymous fixture",
            "capabilities": ["observe", "reason"],
            "permissions": ["request_reasoning"],
            "memory_sink": "memory.jsonl",
        }

    def test_canonical_serialization_ignores_object_insertion_order(self):
        first = self.contract()
        second = dict(reversed(list(first.items())))
        self.assertEqual(canonical_serialize(first), canonical_serialize(second))
        self.assertEqual(fingerprint(first), fingerprint(second))
        self.assertIn("Sovereign anonymous fixture".encode(), canonical_serialize(first))

    def test_canonical_serialization_rejects_non_json_values(self):
        with self.assertRaises(IntegrityError):
            canonical_serialize({"value": math.nan})
        with self.assertRaises(IntegrityError):
            canonical_serialize({"value": object()})

    def test_fingerprint_detects_tampering(self):
        contract = self.contract()
        expected = fingerprint(contract)
        self.assertTrue(verify_fingerprint(contract, expected))
        contract["capabilities"].append("undeclared-after-sealing")
        self.assertFalse(verify_fingerprint(contract, expected))

    def test_hmac_signature_checks_key_and_content(self):
        contract = self.contract()
        signature = sign(contract, b"owner-held-test-key")
        self.assertTrue(verify_signature(contract, signature, b"owner-held-test-key"))
        self.assertFalse(verify_signature(contract, signature, b"wrong-key"))
        changed = {**contract, "identity": "tampered"}
        self.assertFalse(verify_signature(changed, signature, b"owner-held-test-key"))

    def test_seal_and_verify_unsigned_contract(self):
        contract = self.contract()
        sealed = seal(contract)
        self.assertEqual(verify(sealed), contract)
        self.assertNotIn("integrity", contract)
        with self.assertRaisesRegex(IntegrityError, "signature is required"):
            verify(sealed, require_signature=True)

    def test_signed_contract_fails_closed_on_tampering(self):
        sealed = seal(self.contract(), b"owner-held-test-key")
        sealed["permissions"] = ["invented-permission"]
        with self.assertRaisesRegex(IntegrityError, "fingerprint"):
            verify(sealed, b"owner-held-test-key")

    def test_signed_contract_requires_correct_key(self):
        sealed = seal(self.contract(), b"owner-held-test-key")
        with self.assertRaisesRegex(IntegrityError, "key is required"):
            verify(sealed)
        with self.assertRaisesRegex(IntegrityError, "signature verification failed"):
            verify(sealed, b"wrong-key")

    def test_verification_returns_no_invented_identity_or_defaults(self):
        minimal = {"manifest_version": 1, "capabilities": []}
        verified = verify(seal(minimal))
        self.assertEqual(verified, minimal)
        self.assertNotIn("identity", verified)
        self.assertNotIn("being_id", verified)
        self.assertNotIn("name", verified)

    def test_unknown_integrity_metadata_and_overwrite_are_rejected(self):
        sealed = seal(self.contract())
        sealed["integrity"]["authority"] = "invented"
        with self.assertRaisesRegex(IntegrityError, "Unknown integrity"):
            verify(sealed)
        with self.assertRaisesRegex(IntegrityError, "already contains"):
            seal(sealed)


if __name__ == "__main__":
    unittest.main()
