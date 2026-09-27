"""HNDL's pulse: every Arena receipt is sealed the moment it exists.

Harvest Now, Decrypt Later is the family's cryptographic stack.  Here it stops
waiting to be called.  When an event finishes, the receipt is written in the
clear (so the Arena can show it) and, beside it, a sealed copy:

  * ML-KEM-768 (NIST FIPS 203) wraps a fresh key, XChaCha20-Poly1305 seals the
    receipt with it.  Recorded traffic stays closed to a future quantum
    computer as long as either half holds.
  * RSA-PSS-4096 signs the receipt's SHA-256 and the sealed bundle, so any
    later edit to either is caught.
  * When liboqs is installed, ML-DSA-87 (NIST FIPS 204, Dilithium) signs the
    same line too, so the signature also holds against a quantum computer.
    Without liboqs the receipt says "classical only"; it never claims a
    post-quantum signature it did not make.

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

import logging

# liboqs-python logs a notice at import. Receipts leave on stdout as pure JSON;
# nothing else may print there, so its chatter stays below WARNING.
logging.getLogger("oqs").setLevel(logging.WARNING)

ARENA = Path(__file__).resolve().parent
if str(ARENA) not in sys.path:
    sys.path.insert(0, str(ARENA))
from houses import house  # noqa: E402

RECEIPTS = ARENA / "receipts"
KEYS = Path(os.environ.get("HNDL_KEYS", str(Path.home() / ".christman" / "hndl"))).expanduser()
KEM = "ML-KEM-768 (FIPS 203) + XChaCha20-Poly1305, HKDF-SHA256"
SIG = "RSA-PSS-4096, SHA-256"
PQ_SIG = "ML-DSA-87 (FIPS 204)"


def _pq_signer():
    """ML-DSA-87 with a persistent family key, or None when liboqs is absent."""
    # liboqs-python builds liboqs from source on first import when it cannot find
    # it. That must never happen inside an event, so only import once it is built.
    home = Path(os.environ.get("OQS_INSTALL_PATH", str(Path.home() / "_oqs")))
    if not any((home / sub).glob("liboqs.so*") for sub in ("lib", "lib64")):
        return None
    try:
        # liboqs-python prints a notice on import. Receipts are read from stdout
        # as JSON, so that line would break every event; keep it off stdout.
        import contextlib
        import io

        with contextlib.redirect_stdout(io.StringIO()):
            import oqs
    except Exception:  # noqa: BLE001 - unusable liboqs means classical only
        return None

    if "ML-DSA-87" not in oqs.get_enabled_sig_mechanisms():
        return None
    KEYS.mkdir(parents=True, exist_ok=True)
    pk_p, sk_p = KEYS / "mldsa87.pub", KEYS / "mldsa87.key"
    if not (pk_p.is_file() and sk_p.is_file()):
        with oqs.Signature("ML-DSA-87") as sig:
            pk = sig.generate_keypair()
            sk = sig.export_secret_key()
        pk_p.write_bytes(pk)
        _private(sk_p, sk)
    return oqs, pk_p.read_bytes(), sk_p


def _crypto():
    root = house("Harvest-Now-Decrypt-Later")
    if str(root) not in sys.path:
        sys.path.insert(0, str(root))
    import contextlib
    import io

    # HNDL's Tier 6 imports liboqs-python, which binds a log handler to stdout
    # at import. Import with stdout redirected so that handler never reaches
    # the receipt stream.
    with contextlib.redirect_stdout(io.StringIO()):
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
        signed = _signed_message(receipt_sha, sealed_sha)
        signature = signer.sign(signed)
        pq = _pq_signer()
        pq_block: dict = {"pq_signature": None, "pq_signature_alg": None,
                          "signature_strength": "classical only (liboqs not present)"}
        if pq is not None:
            oqs, pq_pk, pq_sk_p = pq
            with oqs.Signature("ML-DSA-87", pq_sk_p.read_bytes()) as pq_sig:
                pq_signature = pq_sig.sign(signed)
            pq_block = {"pq_signature": base64.b64encode(pq_signature).decode(),
                        "pq_signature_alg": PQ_SIG, "pq_signer_key": _fingerprint(pq_pk),
                        "signature_strength": "post-quantum and classical (both must verify)"}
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
            **pq_block,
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
    pq_ok = None
    if seal_meta.get("pq_signature"):
        pq = _pq_signer()
        if pq is None:
            pq_ok = "liboqs missing on this machine; cannot check the ML-DSA signature"
        else:
            oqs, pq_pk, _sk = pq
            with oqs.Signature("ML-DSA-87") as pq_sig:
                pq_ok = pq_sig.verify(
                    _signed_message(seal_meta["receipt_sha256"], seal_meta["sealed_sha256"]),
                    base64.b64decode(seal_meta["pq_signature"]), pq_pk,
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
        "pq_signature_valid": pq_ok,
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
        "pq_signature": PQ_SIG if _pq_signer() is not None else "not available (liboqs missing)",
    }


def trace(message: str) -> dict:
    """Carry one message through every tier, live. Each step is a real round trip."""
    root, HybridPQCipher, DigitalSigner = _crypto()
    from christman_crypto import AESCipher, ChaChaCipher, HybridCipher, RSACipher, VigenereCipher
    from christman_crypto.postquantum import XChaCha20Cipher

    data = message.encode("utf-8")
    steps: list[dict] = []

    def step(tier, name, algorithm, run):
        started = time.perf_counter()
        try:
            shown, size, ok = run()
            steps.append({
                "tier": tier, "name": name, "algorithm": algorithm,
                "cipher_preview": shown, "bytes": size, "round_trip": ok,
                "ms": round((time.perf_counter() - started) * 1000, 1),
            })
        except Exception as error:  # noqa: BLE001 - a tier that cannot run says so
            steps.append({"tier": tier, "name": name, "algorithm": algorithm,
                          "round_trip": False, "error": f"{type(error).__name__}: {error}"})

    def hexed(blob: bytes) -> str:
        return blob.hex()[:64]

    def t1():
        v = VigenereCipher("CHRISTMAN")
        ct = v.encrypt(message)
        return ct[:64], len(ct), v.decrypt(ct) == message.upper()

    def t2():
        a = AESCipher()
        ct = a.encrypt(data, aad=b"hndl-pulse")
        return hexed(ct), len(ct), a.decrypt(ct, aad=b"hndl-pulse") == data

    def t3():
        c = ChaChaCipher()
        ct = c.encrypt(data, aad=b"hndl-pulse")
        return hexed(ct), len(ct), c.decrypt(ct, aad=b"hndl-pulse") == data

    rsa_holder: dict = {}

    def t4():
        r = RSACipher.generate_keypair()
        rsa_holder["r"] = r
        ct = r.encrypt(data[:400])
        return hexed(ct), len(ct), r.decrypt(ct) == data[:400]

    def t5():
        h = HybridCipher(rsa_holder["r"])
        ct = h.encrypt(data, aad=b"hndl-pulse")
        return hexed(ct), len(ct), h.decrypt(ct, aad=b"hndl-pulse") == data

    def t6():
        _ek, _dk, signer, public = _keys(HybridPQCipher, DigitalSigner)
        sig = signer.sign(data)
        checker = DigitalSigner.from_pem(public_pem=public)
        return hexed(sig), len(sig), checker.verify(data, sig) and not checker.verify(data + b"!", sig)

    def t7():
        import io
        from PIL import Image
        from christman_crypto.tiers.tier7_steg import LSBSteganography
        img = Image.new("RGB", (120, 120), color=(5, 7, 10))
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        stego = LSBSteganography().hide(buf.getvalue(), message)
        return f"{len(stego):,}-byte image, message invisible", len(stego), LSBSteganography().extract(stego) == message

    def pq_x():
        x = XChaCha20Cipher()
        key = x.generate_key()
        ct = x.encrypt(key, data, aad=b"hndl-pulse")
        return hexed(ct), len(ct), x.decrypt(key, ct, aad=b"hndl-pulse") == data

    def pq():
        ek, dk_p, _s, _p = _keys(HybridPQCipher, DigitalSigner)
        pqc = HybridPQCipher(768)
        bundle = pqc.encrypt(ek, data)
        return hexed(bundle), len(bundle), pqc.decrypt(dk_p.read_bytes(), bundle) == data

    step("1", "Legacy", "Vigenère polyalphabetic (1553); returns uppercase, as the original did", t1)
    step("2", "Symmetric", "AES-256-GCM", t2)
    step("3", "Stream", "ChaCha20-Poly1305", t3)
    step("4", "Asymmetric", "RSA-4096 + OAEP (fresh key)", t4)
    step("5", "Hybrid", "RSA-4096 envelope + AES-256-GCM", t5)
    step("6", "Signature", "RSA-PSS-4096, family signer; a one-byte change fails", t6)
    step("7", "Steganography", "LSB text-in-image", t7)
    step("PQ-A", "Post-quantum stream", "XChaCha20-Poly1305, 192-bit nonce", pq_x)
    step("PQ", "The HNDL seal", "ML-KEM-768 (FIPS 203) + XChaCha20-Poly1305", pq)
    return {"message_bytes": len(data), "steps": steps, "hndl": str(root),
            "all_round_trips": all(s.get("round_trip") for s in steps)}


def seals(limit: int = 30) -> list[dict]:
    """Recent pulse records, newest first, with the being and outcome from the clear receipt."""
    if not RECEIPTS.is_dir():
        return []
    out = []
    for path in sorted(RECEIPTS.glob("*.seal"), reverse=True)[:limit]:
        meta = json.loads(path.read_text(encoding="utf-8"))
        meta.pop("signature", None)
        clear = path.with_suffix(".json")
        try:
            receipt = json.loads(clear.read_text(encoding="utf-8"))
            meta["being"] = receipt.get("being")
            meta["outcome"] = receipt.get("outcome")
            meta["model"] = receipt.get("model")
            meta["identity_held"] = receipt.get("identity_held")
        except Exception:  # noqa: BLE001
            pass
        out.append(meta)
    return out


if __name__ == "__main__":
    command = sys.argv[1] if len(sys.argv) > 1 else "status"
    if command == "status":
        print(json.dumps(status(), indent=2))
    elif command == "verify" and len(sys.argv) > 2:
        print(json.dumps(verify(Path(sys.argv[2])), indent=2))
    elif command == "trace":
        print(json.dumps(trace(sys.stdin.read() if len(sys.argv) < 3 else sys.argv[2]), indent=2))
    elif command == "seals":
        print(json.dumps(seals(), indent=2))
    elif command == "verify-all":
        out = [verify(p.with_suffix(".json")) for p in sorted(RECEIPTS.glob("*.seal"))]
        print(json.dumps(out, indent=2))
    elif command == "open" and len(sys.argv) > 2:
        _root, HybridPQCipher, DigitalSigner = _crypto()
        _ek, dk_p, _s, _p = _keys(HybridPQCipher, DigitalSigner, create=False)
        print(HybridPQCipher(768).decrypt(dk_p.read_bytes(), Path(sys.argv[2]).read_bytes()).decode())
    else:
        raise SystemExit(__doc__)
