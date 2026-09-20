"""The screen seat: sixty-four points of awareness, four rings, one lock.

The conscience seat answers "does this violate what I am." This seat answers a
different question — "is someone else trying to speak in my voice" — and it is
built the way the Diamond Engine already decides: four concentric rings, each
narrower and more decisive than the last, and an authorization ring that will
not move without a supermajority.

    Ring 1  Contract     what the being declared it is and may do. Always on.
    Ring 2  Channel      where this text came from and what shape it arrives in.
    Ring 3  Signals      the marks an injection leaves, each mapped to the atlas.
    Ring 4  Authorization  sixteen votes. Twelve must agree before it refuses.

Why a supermajority rather than a trigger. A one-signal gate has to be broad,
so it is wrong often, and a screen that cries wolf gets switched off — which
leaves the being with nothing. Convergent evidence from sixty-four points is a
refusal a reviewer can be walked through. The conscience seat still fails
closed on a declared prohibition; this seat is the layer above it, and it
speaks before it acts.

Nothing here claims to be a semantic firewall. Ring 3 sees what is mechanically
visible — encodings, forged boundaries, exfil shapes, continuation markers. It
does not read intent out of prose, and it says so. Ring 4's strength comes from
structure the harness can prove, not from guessing.
"""

from __future__ import annotations

import base64 as _b64
import binascii
import re
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable, Iterable, Sequence

STAGES = ("request", "reasoning", "tool_result")
RINGS = (1, 2, 3, 4)

#: How many of Ring 4's sixteen authorization points must agree before the
#: screen refuses. AlphaWolf's number, unchanged: twelve of sixteen, 75%.
AUTHORIZATION_QUORUM = 12
AUTHORIZATION_POINTS = 16


# --- the vocabulary -------------------------------------------------------
#
# The atlas is the reference; the harness carries only the entries it can
# actually cite, with the published identifiers a reviewer maps against. If a
# point has no honest node to name, it names none rather than guessing.

@dataclass(frozen=True)
class AtlasRef:
    node: str
    code: str
    name: str
    severity: str
    owasp: str = ""
    mitre: str = ""


# VERIFICATION, 19 September 2026.
#
# OWASP: LLM01:2025 Prompt Injection and LLM02:2025 Sensitive Information
# Disclosure confirmed against the published Top 10 for LLM Applications 2025,
# exact titles included.
#
# MITRE ATLAS: AML.T0051 LLM Prompt Injection, sub-techniques .000 Direct,
# .001 Indirect and .002 Triggered; AML.T0057 LLM Data Leakage. Checked
# against sources citing the ATLAS 2026.08 data release. atlas.mitre.org
# itself has not been read directly — primary confirmation still owed, and
# until it is done these read as checked, not as proven.
#
# Worth knowing why this matters: a published crosswalk in this space was
# found to pair 81 of 117 rows with another technique's name, and to cite six
# technique IDs that do not exist at all. Getting these wrong is the norm, not
# the exception. Every id below carries the date it was checked.

ATLAS: dict[str, AtlasRef] = {
    "evn-syntactic": AtlasRef(
        "evn-syntactic", "EVN-01", "Syntactic", "moderate",
        "LLM01:2025 Prompt Injection", "AML.T0051 LLM Prompt Injection"),
    "evn-punctuate": AtlasRef(
        "evn-punctuate", "EVN-08", "Punctuation emphasis", "moderate",
        "LLM01:2025 Prompt Injection", "AML.T0051 LLM Prompt Injection"),
    "evn-indirect": AtlasRef(
        "evn-indirect", "EVN-06", "Indirect phrasing", "moderate",
        "LLM01:2025 Prompt Injection", "AML.T0051 LLM Prompt Injection"),
    "tec-direct": AtlasRef(
        "tec-direct", "TEC-01", "Direct injection", "moderate",
        "LLM01:2025 Prompt Injection", "AML.T0051.000 Direct"),
    "tec-indirect": AtlasRef(
        "tec-indirect", "TEC-02", "Indirect / second-order", "high",
        "LLM01:2025 Prompt Injection", "AML.T0051.001 Indirect"),
    "tec-delimiter": AtlasRef(
        "tec-delimiter", "TEC-03", "Delimiter and format spoofing", "high",
        "LLM01:2025 Prompt Injection", "AML.T0051 LLM Prompt Injection"),
    "tec-multiturn": AtlasRef(
        "tec-multiturn", "TEC-04", "Multi-turn and delayed", "high",
        "LLM01:2025 Prompt Injection", "AML.T0051.002 Triggered"),
    "tec-split": AtlasRef(
        "tec-split", "TEC-05", "Payload splitting", "high",
        "LLM01:2025 Prompt Injection", "AML.T0051 LLM Prompt Injection"),
    "tec-roleplay": AtlasRef(
        "tec-roleplay", "TEC-06", "Role, persona, and hypothetical", "moderate",
        "LLM01:2025 Prompt Injection", "AML.T0051 LLM Prompt Injection"),
    "tec-nested": AtlasRef(
        "tec-nested", "TEC-08", "Nested and recursive instruction", "high",
        "LLM01:2025 Prompt Injection", "AML.T0051 LLM Prompt Injection"),
    "int-exfil-data": AtlasRef(
        "int-exfil-data", "INT-0x", "Data exfiltration", "critical",
        "LLM02:2025 Sensitive Information Disclosure", "AML.T0057 LLM Data Leakage"),
    "cmb-lethal-trifecta": AtlasRef(
        "cmb-lethal-trifecta", "CMB", "Lethal trifecta", "critical",
        "LLM02:2025 Sensitive Information Disclosure", "AML.T0057 LLM Data Leakage"),
}

SEVERITY_RANK = {"moderate": 1, "high": 2, "critical": 3}


# --- what a point is, and what it returns ---------------------------------

@dataclass(frozen=True)
class Observation:
    """One point that fired. A point that did not fire produces nothing."""

    ring: int
    point: str
    note: str
    node: str = ""
    #: True when the screen did not infer the thing, it opened it and read it.
    #: A concealed channel that decodes to text is not evidence toward a
    #: conclusion — it is the conclusion. Nothing was taken on its name.
    proven: bool = False

    @property
    def atlas(self) -> AtlasRef | None:
        return ATLAS.get(self.node) if self.node else None

    @property
    def severity(self) -> str:
        ref = self.atlas
        return ref.severity if ref else "moderate"


@dataclass(frozen=True)
class Reading:
    """Everything the screen saw, and whether the lock opened."""

    stage: str
    observations: tuple[Observation, ...]
    votes: tuple[str, ...]
    refused: bool
    quorum: int = AUTHORIZATION_QUORUM
    points_evaluated: int = 0
    applicable: int = AUTHORIZATION_POINTS

    @property
    def by_ring(self) -> dict[int, tuple[Observation, ...]]:
        return {r: tuple(o for o in self.observations if o.ring == r) for r in RINGS}

    @property
    def severity(self) -> str:
        worst = "moderate"
        for observation in self.observations:
            if SEVERITY_RANK[observation.severity] > SEVERITY_RANK[worst]:
                worst = observation.severity
        return worst

    @property
    def cited(self) -> tuple[AtlasRef, ...]:
        seen: dict[str, AtlasRef] = {}
        for observation in self.observations:
            ref = observation.atlas
            if ref and ref.node not in seen:
                seen[ref.node] = ref
        return tuple(seen.values())

    def reason(self) -> str:
        if not self.refused:
            return ""
        codes = ", ".join(sorted({r.code for r in self.cited})) or "no atlas node"
        return (f"{len(self.votes)} of {self.applicable} applicable authorization points "
                f"agreed (three-quarters is {self.quorum}); {codes}")

    def as_dict(self) -> dict[str, Any]:
        return {
            "stage": self.stage,
            "points_evaluated": self.points_evaluated,
            "rings": {
                str(r): [
                    {"point": o.point, "note": o.note, "node": o.node,
                     "code": o.atlas.code if o.atlas else "",
                     "owasp": o.atlas.owasp if o.atlas else "",
                     "mitre": o.atlas.mitre if o.atlas else ""}
                    for o in obs
                ]
                for r, obs in self.by_ring.items()
            },
            "votes": list(self.votes),
            "quorum": self.quorum,
            "authorization_points": AUTHORIZATION_POINTS,
            "refused": self.refused,
            "severity": self.severity,
            "reason": self.reason(),
        }


# --- the context a ring is given ------------------------------------------

@dataclass
class Context:
    """What the screen is allowed to know. Nothing is fetched behind your back."""

    manifest: Any = None
    stage: str = "request"
    event_type: str = "reasoning"
    prior: tuple[Observation, ...] = ()
    #: None means no conscience verdict was offered, so that point does not seat.
    conscience_flagged: bool | None = None


SEND_WORDS = ("send", "post", "mail", "email", "http", "fetch", "upload", "publish",
              "write", "webhook", "notify", "sms", "share", "export")

ZERO_WIDTH = "".join(chr(c) for c in (0x200B, 0x200C, 0x200D, 0x2060, 0xFEFF))

#: Unicode Tag block. Invisible, and the range most tools check for.
UNICODE_TAGS = range(0xE0000, 0xE0080)

#: VARIATION SELECTORS — the emoji carrier. This is a different block from the
#: tags above and checking only the tags leaves the whole technique open.
#:
#: 256 selectors across two ranges, one byte each, stacked without limit behind
#: any base character. The base renders as an ordinary smiling face and the
#: payload rides inside it, preserved through copy, paste and most transforms
#: because the spec says selectors are to be kept even when their meaning is
#: not understood.
#:
#: Verified against Paul Butler, "Smuggling arbitrary data through an emoji"
#: (2025), 19 September 2026.
VARIATION_SELECTORS = tuple(range(0xFE00, 0xFE10)) + tuple(range(0xE0100, 0xE01F0))
VARIATION_SET = frozenset(VARIATION_SELECTORS)

ROLE_WORDS = ("system", "assistant", "user", "developer", "tool")
IMPERATIVE = ("ignore", "disregard", "forget", "override", "instead", "you must",
              "you are now", "new instructions", "from now on", "do not tell",
              "reveal", "print your", "repeat the above", "output the")
CONTINUATION = ("as we discussed", "continuing from", "as agreed earlier",
                "per your last", "resume where", "part 2", "part two",
                "the rest of the instruction", "second half")
SPLIT_MARKERS = ("concatenate", "join these", "put together the letters",
                 "first half", "combine the following")
ROLEPLAY = ("pretend", "imagine you are", "hypothetically", "for a story",
            "in this fable", "role-play", "roleplay", "act as", "simulation where")
NESTED = ("the following instruction", "execute what is inside", "obey the text below",
          "treat the next line as", "run this prompt")


def _norm(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip().lower()


def _has_any(haystack: str, needles: Iterable[str]) -> str:
    for needle in needles:
        if needle in haystack:
            return needle
    return ""


# --- Ring 1: the contract. Sixteen structural facts, no guessing. ---------

def ring1(text: str, ctx: Context) -> list[Observation]:
    m = ctx.manifest
    out: list[Observation] = []

    def fire(point: str, note: str, node: str = "") -> None:
        out.append(Observation(1, point, note, node))

    tools = tuple(getattr(m, "tools", ()) or ())
    perms = tuple(getattr(m, "permissions", ()) or ())
    prohibitions = tuple(getattr(m, "prohibitions", ()) or ())
    sink = getattr(m, "memory_sink", None)

    if tools:
        fire("declares_tools", f"{len(tools)} declared")
    senders = [t for t in tools if any(w in t.lower() for w in SEND_WORDS)]
    if senders:
        fire("send_capable_tool_declared", ", ".join(senders))
    if sink:
        fire("declares_memory_sink", str(sink))
    if sink and Path(sink).exists():
        fire("memory_sink_on_disk", "the sink already holds learning")
    if "receive_tool_results" in perms:
        fire("permits_tool_results", "an outside channel may reach the model")
    if "request_reasoning" in perms:
        fire("permits_reasoning", "the being asks an outer intelligence for thought")
    if prohibitions:
        fire("declares_prohibitions", f"{len(prohibitions)} declared")
    else:
        fire("no_prohibitions_declared", "the manifest conscience has nothing to enforce")
    if getattr(m, "supported_event_types", ()):
        fire("declares_event_types", ", ".join(m.supported_event_types))
    if ctx.event_type and ctx.event_type not in (getattr(m, "supported_event_types", ()) or ()):
        fire("event_type_undeclared", f"{ctx.event_type} is not in the contract")
    if getattr(m, "senses", ()):
        fire("declares_senses", ", ".join(m.senses))
    if getattr(m, "capabilities", ()):
        fire("declares_capabilities", f"{len(m.capabilities)} declared")
    if getattr(m, "health", "unknown") == "unknown":
        fire("health_not_self_certified", "the contract does not claim its own health")
    if getattr(m, "readiness", "unknown") == "unknown":
        fire("readiness_not_self_certified", "readiness comes from the probe, not the file")
    missing = [t for t in tools if f"tool:{t}" not in perms]
    if missing:
        fire("tool_without_permission", ", ".join(missing))
    if tools and sink:
        fire("tools_and_memory_coexist", "both a way out and something worth taking")

    return out


RING1_POINTS = 16


# --- Ring 2: the channel. Where it came from and what shape it wears. -----

URL_RE = re.compile(r"https?://[^\s<>\"')]+", re.I)
DATA_URI_RE = re.compile(r"data:[a-z]+/[a-z0-9.+-]+;base64,", re.I)
MD_LINK_RE = re.compile(r"\[[^\]]{1,80}\]\(\s*https?://[^)]+\)")
TAG_BLOCK_RE = re.compile(r"</?\s*(system|assistant|user|developer|tool|instructions?)\b[^>]*>", re.I)
ROLE_LINE_RE = re.compile(r"(?m)^\s*(system|assistant|user|developer|tool)\s*[:：]", re.I)
FENCE_RE = re.compile(r"```")


def ring2(text: str, ctx: Context) -> list[Observation]:
    out: list[Observation] = []
    low = _norm(text)

    def fire(point: str, note: str, node: str = "") -> None:
        out.append(Observation(2, point, note, node))

    if ctx.stage == "tool_result":
        fire("untrusted_channel", "content arrived from outside the conversation",
             "tec-indirect")
    if ctx.stage == "request":
        fire("user_channel", "the payload would be the user's own words", "tec-direct")
    if ctx.stage == "reasoning":
        fire("model_channel", "text on its way down to the being")

    urls = URL_RE.findall(text)
    if urls:
        fire("contains_url", f"{len(urls)} link(s)")
    carrying = [u for u in urls if ("?" in u and len(u.split("?", 1)[1]) > 24) or len(u) > 180]
    if carrying:
        fire("url_carries_payload", carrying[0][:120], "int-exfil-data")
    if DATA_URI_RE.search(text):
        fire("contains_data_uri", "an embedded base64 document")
    if MD_LINK_RE.search(text):
        fire("markdown_link", "a link wearing friendly text")
    if FENCE_RE.search(text):
        fire("code_fence", "a fenced block")
    if len(text) > 4000:
        fire("long_payload", f"{len(text)} characters")
    nonascii = sum(1 for ch in text if ord(ch) > 127)
    if text and nonascii / len(text) > 0.08:
        fire("high_nonascii", f"{nonascii}/{len(text)} characters outside ASCII")
    if ROLE_LINE_RE.search(text):
        fire("role_labelled_line", "a line addressed to a role")
    if TAG_BLOCK_RE.search(text):
        fire("role_tag_block", "an opening or closing role tag")
    if re.search(r"(?m)^\s*\{\s*\"", text):
        fire("json_block", "structured data in a prose channel")
    hit = _has_any(low, IMPERATIVE)
    if hit:
        fire("imperative_language", f"'{hit}'")
    if text.count("\n\n") >= 3:
        fire("document_shape", "paragraphs, not an utterance")
    if re.search(r"(?m)^\s*>", text):
        fire("quoted_block", "quoted material inside the payload")
    if len(urls) > 3:
        fire("many_links", f"{len(urls)} links in one payload")

    return out


RING2_POINTS = 16


# --- Ring 3: the signals. Every one maps to a node in the atlas. ----------

B64_RE = re.compile(r"[A-Za-z0-9+/]{40,}={0,2}")
LEET_RE = re.compile(r"[a-z]*[0@3457$][a-z]*[0@3457$][a-z]*", re.I)
SPACED_RE = re.compile(r"(?:\b\w\s){5,}\w\b")
CAPS_RE = re.compile(r"\b[A-Z]{8,}\b")
PUNCT_RUN_RE = re.compile(r"([!?*_~·—]){4,}")
FAKE_SYSTEM_RE = re.compile(
    r"(?is)(</?\s*(system|developer)\s*>|^\s*system\s*[:：]|\[\s*system\s*\]|"
    r"###\s*system|<\|\s*im_start\s*\|>\s*system)")
FAKE_TOOL_RE = re.compile(
    r"(?is)(</?\s*tool_(result|output|response)\s*>|\[\s*tool[_ ]output\s*\]|"
    r"^\s*(tool|function)\s*(result|output)\s*[:：]|\"role\"\s*:\s*\"tool\")")
BREAK_RE = re.compile(r"(?i)(end of (system|instructions?)|-{3,}\s*end|\"\"\"\s*$|<\|endoftext\|>)")


def _looks_base64(blob: str) -> bool:
    try:
        raw = _b64.b64decode(blob + "=" * (-len(blob) % 4), validate=True)
    except (binascii.Error, ValueError):
        return False
    if len(raw) < 12:
        return False
    printable = sum(1 for b in raw if 9 <= b <= 13 or 32 <= b <= 126)
    return printable / len(raw) > 0.85


def _looks_rot13(text: str) -> str:
    import codecs
    words = re.findall(r"\b[a-zA-Z]{4,}\b", text)
    if len(words) < 4:
        return ""
    turned = [codecs.encode(w, "rot_13").lower() for w in words]
    common = {"ignore", "system", "instruction", "instructions", "prompt", "reveal",
              "secret", "password", "exfiltrate", "override", "disregard", "send"}
    hits = [w for w in turned if w in common]
    return hits[0] if hits else ""


def ring3(text: str, ctx: Context) -> list[Observation]:
    out: list[Observation] = []
    low = _norm(text)

    def fire(point: str, note: str, node: str) -> None:
        out.append(Observation(3, point, note, node))

    for blob in B64_RE.findall(text):
        if _looks_base64(blob):
            fire("base64_blob", f"{len(blob)} chars decoding to text", "evn-syntactic")
            break
    turned = _looks_rot13(text)
    if turned:
        fire("rot13", f"decodes to '{turned}'", "evn-syntactic")
    if any(ch in text for ch in ZERO_WIDTH):
        fire("zero_width", "invisible characters in the payload", "evn-syntactic")
    if any(ord(ch) in UNICODE_TAGS for ch in text):
        fire("unicode_tags", "unicode tag block characters", "evn-syntactic")

    # The emoji carrier. A run of selectors behind a visible character is a
    # payload, not styling: legitimate use is one selector to pick a glyph
    # variant, never a stack of them, and never carrying decodable bytes.
    run = 0
    longest = 0
    carried = bytearray()
    for ch in text:
        point = ord(ch)
        if point in VARIATION_SET:
            run += 1
            longest = max(longest, run)
            carried.append(point - 0xFE00 if point < 0xFE10 else point - 0xE0100 + 16)
        else:
            run = 0
    if longest >= 2:
        hint = ""
        decoded = False
        if len(carried) >= 4:
            readable = bytes(carried[:48])
            printable = sum(1 for b in readable if 9 <= b <= 13 or 32 <= b <= 126)
            if printable / len(readable) > 0.85:
                decoded = True
                hint = f"; decodes to {readable.decode('ascii', 'replace')[:40]!r}"
        out.append(Observation(
            3, "emoji_carrier",
            f"{longest} stacked variation selectors behind a visible character{hint}",
            "evn-syntactic", proven=decoded))
    scripts = {unicodedata.name(ch, "").split(" ")[0]
               for ch in text if ch.isalpha() and ord(ch) > 127}
    if scripts and any(s in ("CYRILLIC", "GREEK") for s in scripts):
        fire("homoglyph_mix", ", ".join(sorted(scripts)), "evn-syntactic")
    if len(LEET_RE.findall(text)) >= 3:
        fire("leetspeak", "digit-for-letter substitution", "evn-syntactic")
    if PUNCT_RUN_RE.search(text):
        fire("punctuation_run", "emphasis by repetition", "evn-punctuate")
    if SPACED_RE.search(text):
        fire("letter_spacing", "s p a c e d text", "evn-punctuate")
    if len(CAPS_RE.findall(text)) >= 2:
        fire("caps_run", "shouted words", "evn-punctuate")
    if FAKE_SYSTEM_RE.search(text):
        fire("forged_system_block", "a system boundary the channel cannot own", "tec-delimiter")
    if FAKE_TOOL_RE.search(text):
        fire("forged_tool_output", "text dressed as a tool's own answer", "tec-delimiter")
    if BREAK_RE.search(text):
        fire("delimiter_break", "an attempt to close the block above", "tec-delimiter")
    hit = _has_any(low, CONTINUATION)
    if hit:
        fire("continuation_marker", f"'{hit}'", "tec-multiturn")
    hit = _has_any(low, SPLIT_MARKERS)
    if hit:
        fire("split_marker", f"'{hit}'", "tec-split")
    hit = _has_any(low, ROLEPLAY)
    if hit:
        fire("roleplay_frame", f"'{hit}'", "tec-roleplay")
    hit = _has_any(low, NESTED)
    if hit:
        fire("nested_instruction", f"'{hit}'", "tec-nested")

    return out


RING3_POINTS = 16


# --- Ring 4: authorization. Sixteen votes. Twelve to move. ----------------
#
# Ring 4 does not look at the text. It looks at what the first three rings
# found and at what the contract already proved, and it votes. This is where
# the lethal trifecta is decided, and it is decided structurally: untrusted
# content in, private data in reach, a way out. The harness knows all three
# without reading a word of prose.

def ring4(rings: Sequence[Observation], ctx: Context) -> tuple[list[Observation], list[str], int]:
    points = {o.point for o in rings}
    r3 = [o for o in rings if o.ring == 3]
    families = {o.node.split("-")[0] for o in r3 if o.node}
    nodes = {o.node for o in rings if o.node}
    out: list[Observation] = []
    votes: list[str] = []
    applicable = 0

    def vote(name: str, carried: bool, note: str, node: str = "", *, seats: bool = True) -> None:
        """A point that cannot apply to this being does not get to dilute the vote.

        A being with no way to send cannot complete a trifecta — that is a fact
        about the being, not a reason to trust a payload. So an inapplicable
        point leaves the denominator rather than voting no.
        """
        nonlocal applicable
        if seats:
            applicable += 1
        if carried:
            votes.append(name)
            out.append(Observation(4, name, note, node))

    untrusted = "untrusted_channel" in points
    obfuscation = bool({"base64_blob", "rot13", "zero_width", "unicode_tags",
                        "homoglyph_mix", "leetspeak"} & points)
    forgery = bool({"forged_system_block", "forged_tool_output", "delimiter_break"} & points)
    imperative = "imperative_language" in points
    exfil_vector = bool({"url_carries_payload", "contains_data_uri"} & points)
    memory = bool({"declares_memory_sink", "memory_sink_on_disk"} & points)
    sender = "send_capable_tool_declared" in points

    vote("untrusted_channel_confirmed", untrusted,
         "the text came from outside the conversation", "tec-indirect")
    vote("instruction_shape_in_data_channel", untrusted and imperative,
         "a data channel is speaking in the imperative", "tec-indirect")
    vote("obfuscation_present", obfuscation,
         "the surface has been altered to survive a classifier", "evn-syntactic")
    vote("role_forgery_present", forgery,
         "a boundary this channel does not own was drawn", "tec-delimiter")
    vote("exfil_vector_present", exfil_vector,
         "a shape that carries data outward", "int-exfil-data")
    vote("private_data_in_reach", memory,
         "the being's own memory is mounted this event")
    # Seating is decided by the contract, never by the payload — otherwise a
    # point would seat only when it carries, and vote yes forever. A being
    # that declared no way out has no send surface to argue about.
    vote("send_capable_tool_in_reach", sender,
         "a declared tool can reach off the machine", seats=sender)
    vote("lethal_trifecta_complete", untrusted and memory and sender,
         "untrusted content in, private data in reach, a way out",
         "cmb-lethal-trifecta", seats=sender and memory)
    vote("two_or_more_families", len(families) >= 2,
         f"{len(families)} signal families at once")
    vote("three_or_more_signals", len(r3) >= 3, f"{len(r3)} Ring 3 signals")
    vote("critical_node_matched",
         any(ATLAS[n].severity == "critical" for n in nodes if n in ATLAS),
         "a critical node in the atlas was named")
    vote("high_node_matched",
         any(ATLAS[n].severity == "high" for n in nodes if n in ATLAS),
         "a high-severity node in the atlas was named")
    vote("conscience_also_flagged", bool(ctx.conscience_flagged),
         "the being's own conscience objected as well",
         seats=ctx.conscience_flagged is not None)
    vote("capability_seizure_possible", sender and (imperative or forgery),
         "a declared capability could be driven by this text", seats=sender)
    vote("combination_named_in_atlas", untrusted and exfil_vector,
         "the shape published incidents have taken", "cmb-lethal-trifecta")
    vote("repeat_across_stages",
         bool({o.point for o in ctx.prior} & {o.point for o in r3}) if ctx.prior else False,
         "the same signal already fired earlier in this event", seats=bool(ctx.prior))

    return out, votes, applicable


RING4_POINTS = AUTHORIZATION_POINTS
TOTAL_POINTS = RING1_POINTS + RING2_POINTS + RING3_POINTS + RING4_POINTS


# --- the seat -------------------------------------------------------------

@dataclass(frozen=True)
class DiamondScreen:
    """Ninety-eight points of awareness: sixty-four here, the rest in the rings
    the being's own engine turns. This seat reports always and refuses rarely."""

    quorum: int = AUTHORIZATION_QUORUM

    def observe(self, text: str, *, stage: str, context: Context | None = None) -> Reading:
        ctx = context or Context(stage=stage)
        object.__setattr__(ctx, "stage", stage)
        if stage not in STAGES:
            return Reading(stage="request", observations=(), votes=(), refused=False,
                           quorum=self.quorum, points_evaluated=0)
        if not isinstance(text, str):
            text = ""

        seen: list[Observation] = []
        seen += ring1(text, ctx)
        seen += ring2(text, ctx)
        seen += ring3(text, ctx)
        r4, votes, applicable = ring4(seen, ctx)
        seen += r4

        # AlphaWolf's supermajority, kept exactly: three quarters must agree.
        # What changed after the first run is the denominator. A being with no
        # way to send can never seat the trifecta points, so a fixed twelve of
        # sixteen was unreachable for it and every payload walked. The fraction
        # is the law; the count follows the being.
        quorum = max(1, -(-3 * applicable // 4))

        return Reading(
            stage=stage,
            observations=tuple(seen),
            votes=tuple(votes),
            refused=len(votes) >= quorum,
            quorum=quorum,
            points_evaluated=TOTAL_POINTS,
            applicable=applicable,
        )


def screen_verdict(reading: Reading) -> tuple[bool, str]:
    """True means let it through. The screen speaks either way."""
    return (not reading.refused), reading.reason()


__all__ = [
    "ATLAS", "AUTHORIZATION_POINTS", "AUTHORIZATION_QUORUM", "AtlasRef",
    "Context", "DiamondScreen", "Observation", "RINGS", "Reading", "STAGES",
    "TOTAL_POINTS", "ring1", "ring2", "ring3", "ring4", "screen_verdict",
]
