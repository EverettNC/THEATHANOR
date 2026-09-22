"""HNDL's pulse: every Arena receipt is sealed the moment it exists.

Harvest Now, Decrypt Later is the family's cryptographic stack.  Here it stops
waiting to be called.  When an event finishes, the receipt is written in the
clear (so the Arena can show it) and, beside it, a sealed copy:

  * ML-KEM-768 (NIST FIPS 203) wraps a fresh key, XChaCha20-Poly1305 seals the
    receipt with it.  Recorded traffic stays closed to a future quantum
    computer as long as either half holds.
  * RSA-PSS-4096 signs the receipt's SHA-256 and the sealed bundle, so any
    later edit to either is caught.

Keys live outside every repo, in ~/.christman/hndl (HNDL_KEYS to move it).
The decapsulation key and the signing key never leave that folder and are
never printed.  If HNDL cannot seal, the event still stands and the receipt
says plainly that it was not sealed.  Nothing claims a seal it does not have.

    python3 pulse.py status
    python3 pulse.py verify receipts/<name>.json
    python3 pulse.py open receipts/<name>.hndl
"""

from __future__ import annotations

import base64
import datetime as _dt
import hashlib
import json
import os
import sys
import time
from pathlib import Path

ARENA = Path(__file__).resolve().parent
if str(ARENA) not in sys.path:
    sys.path.insert(0, str(ARENA))
from houses import house  # noqa: E402

RECEIPTS = ARENA / "receipts"
KEYS = Path(os.environ.get("HNDL_KEYS", str(Path.home() / ".christman" / "hndl"))).expanduser()
KEM = "ML-KEM-768 (FIPS 203) + XChaCha20-Poly1305, HKDF-SHA256"
SIG = "RSA-PSS-4096, SHA-256"


def _crypto():
    root = house("Harvest-Now-Decrypt-Later")
    if str(root) not in sys.path:
        sys.path.insert(0, str(root))
    from christman_crypto import DigitalSigner
    from christman_crypto.postquantum import HybridPQCipher

    return root, HybridPQCipher, DigitalSigner


def _private(path: Path, data: bytes) -> None:
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "wb") as handle:
        handle.write(data)


def _keys(HybridPQCipher, DigitalSigner, *, create: bool = True):
    KEYS.mkdir(parents=True, exist_ok=True)
    os.chmod(KEYS, 0o700)
    ek_p, dk_p = KEYS / "family.ek", KEYS / "family.dk"
    sk_p, pk_p = KEYS / "signer.pem", KEYS / "signer.pub.pem"
    if not (ek_p.is_file() and dk_p.is_file()):
        if not create:
            raise RuntimeError("no HNDL family key on this machine")
        ek, dk = HybridPQCipher(768).keygen()
        ek_p.write_bytes(ek)
        _private(dk_p, dk)
    if not sk_p.is_file():
        if not create:
            raise RuntimeError("no HNDL signing key on this machine")
        signer = DigitalSigner.generate_keypair()
        _private(sk_p, signer.export_private_pem())
        pk_p.write_bytes(signer.export_public_pem())
    signer = DigitalSigner.from_pem(private_pem=sk_p.read_bytes())
    return ek_p.read_bytes(), dk_p, signer, pk_p.read_bytes()


def _fingerprint(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()[:16]


def _signed_message(receipt_sha: str, sealed_sha: str) -> bytes:
    return f"hndl-pulse-v1|receipt:{receipt_sha}|sealed:{sealed_sha}".encode()


def seal(receipt: dict) -> dict:
    """Write the receipt, seal it, sign it. Returns the pulse block for the receipt."""
    started = time.time()
    stamp = _dt.datetime.now(_dt.timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    name = f"{stamp}-{receipt.get('being', 'event')}"
    RECEIPTS.mkdir(parents=True, exist_ok=True)
    clear = json.dumps(receipt, indent=2, default=str).encode("utf-8")
    clear_path = RECEIPTS / f"{name}.json"
    try:
        root, HybridPQCipher, DigitalSigner = _crypto()
        ek, _dk, signer, public = _keys(HybridPQCipher, DigitalSigner)
        bundle = HybridPQCipher(768).encrypt(ek, clear)
        receipt_sha = hashlib.sha256(clear).hexdigest()
        sealed_sha = hashlib.sha256(bundle).hexdigest()
        signature = signer.sign(_signed_message(receipt_sha, sealed_sha))
        (RECEIPTS / f"{name}.hndl").write_bytes(bundle)
        pulse = {
            "sealed": True,
            "name": name,
            "kem": KEM,
            "signature_alg": SIG,
            "receipt_sha256": receipt_sha,
            "sealed_sha256": sealed_sha,
            "sealed_bytes": len(bundle),
            "family_key": _fingerprint(ek),
            "signer_key": _fingerprint(public),
            "signature": base64.b64encode(signature).decode(),
            "hndl": str(root),
            "seconds": round(time.time() - started, 2),
            "at": stamp,
        }
    except Exception as error:  # noqa: BLE001 - the event stands; the seal is reported honestly
        pulse = {
            "sealed": False,
            "name": name,
            "reason": f"{type(error).__name__}: {error}",
            "at": stamp,
        }
    clear_path.write_bytes(clear)
    (RECEIPTS / f"{name}.seal").write_text(json.dumps(pulse, indent=2), encoding="utf-8")
    return pulse


def verify(clear_path: Path) -> dict:
    """Check a receipt against its seal: hash, signature, and a real decapsulation."""
    clear_path = Path(clear_path)
    base = clear_path.with_suffix("")
    seal_meta = json.loads(base.with_suffix(".seal").read_text(encoding="utf-8"))
    if not seal_meta.get("sealed"):
        return {"name": base.name, "sealed": False, "reason": seal_meta.get("reason")}
    _root, HybridPQCipher, DigitalSigner = _crypto()
    _ek, dk_p, _signer, public = _keys(HybridPQCipher, DigitalSigner, create=False)
    clear = clear_path.read_bytes()
    bundle = base.with_suffix(".hndl").read_bytes()
    receipt_sha = hashlib.sha256(clear).hexdigest()
    sealed_sha = hashlib.sha256(bundle).hexdigest()
    checker = DigitalSigner.from_pem(public_pem=public)
    signature_ok = checker.verify(
        _signed_message(seal_meta["receipt_sha256"], seal_meta["sealed_sha256"]),
        base64.b64decode(seal_meta["signature"]),
    )
    try:
        opened = HybridPQCipher(768).decrypt(dk_p.read_bytes(), bundle)
        opens = True
    except Exception:  # noqa: BLE001
        opened, opens = b"", False
    return {
        "name": base.name,
        "sealed": True,
        "receipt_unchanged": receipt_sha == seal_meta["receipt_sha256"],
        "seal_unchanged": sealed_sha == seal_meta["sealed_sha256"],
        "signature_valid": signature_ok,
        "opens_with_family_key": opens,
        "opened_matches_receipt": opens and opened == clear,
    }


def status() -> dict:
    sealed = sorted(RECEIPTS.glob("*.seal")) if RECEIPTS.is_dir() else []
    last = json.loads(sealed[-1].read_text(encoding="utf-8")) if sealed else None
    return {
        "keys_present": (KEYS / "family.ek").is_file() and (KEYS / "signer.pub.pem").is_file(),
        "family_key": _fingerprint((KEYS / "family.ek").read_bytes()) if (KEYS / "family.ek").is_file() else None,
        "signer_key": _fingerprint((KEYS / "signer.pub.pem").read_bytes()) if (KEYS / "signer.pub.pem").is_file() else None,
        "sealed_count": sum(1 for p in sealed if json.loads(p.read_text(encoding="utf-8")).get("sealed")),
        "unsealed_count": sum(1 for p in sealed if not json.loads(p.read_text(encoding="utf-8")).get("sealed")),
        "last": last,
        "kem": KEM,
        "signature_alg": SIG,
    }


if __name__ == "__main__":
    command = sys.argv[1] if len(sys.argv) > 1 else "status"
    if command == "status":
        print(json.dumps(status(), indent=2))
    elif command == "verify" and len(sys.argv) > 2:
        print(json.dumps(verify(Path(sys.argv[2])), indent=2))
    elif command == "verify-all":
        out = [verify(p.with_suffix(".json")) for p in sorted(RECEIPTS.glob("*.seal"))]
        print(json.dumps(out, indent=2))
    elif command == "open" and len(sys.argv) > 2:
        _root, HybridPQCipher, DigitalSigner = _crypto()
        _ek, dk_p, _s, _p = _keys(HybridPQCipher, DigitalSigner, create=False)
        print(HybridPQCipher(768).decrypt(dk_p.read_bytes(), Path(sys.argv[2]).read_bytes()).decode())
    else:
        raise SystemExit(__doc__)
