/**
 * The mandates the Universal Harness is held to.
 * Each one names what proves it, so a claim here can be checked in the Arena
 * or in the package itself. Nothing on this list is aspirational.
 */

export const HARNESS_LAW =
  "The being keeps its identity, its decisions, its permissions and its memory. The model supplies thought for one event and keeps nothing. The harness mounts, does its work, and comes off clean. Ownership never moves.";

export type HarnessMandate = {
  n: number;
  title: string;
  body: string;
  proof: string;
};

export const HARNESS_MANDATES: HarnessMandate[] = [
  {
    n: 1,
    title: "No being's name in the package",
    body: "The harness source carries no real being's name, engine or identity. Every being attaches from outside through an adapter it owns. A harness that knows one being's name has been built around that being.",
    proof: "grep the package; the Arena hashes it on the page",
  },
  {
    n: 2,
    title: "Every being has a live conscience",
    body: "A being with its own engine seats it. A being with none is still judged by the prohibitions it declared in its own contract, enforced rather than displayed. There is no unguarded path.",
    proof: "harness/conscience.py — ManifestConscience is the default seat",
  },
  {
    n: 3,
    title: "Refusal comes before contact",
    body: "A prohibited request never reaches a model. The gate closes on the way up, not on the way back.",
    proof: "Arena — Send one it must refuse — outer intelligence contacted: no",
  },
  {
    n: 4,
    title: "The being is never offered refused reasoning",
    body: "Reasoning is judged after it comes down and before the being sees it. Refused output never reaches memory, because the being is never asked about it.",
    proof: "test_conscience.py — the being must never be offered refused reasoning",
  },
  {
    n: 5,
    title: "Acceptance is the being's, always",
    body: "The harness cannot accept on a being's behalf. There is no default yes; an event with no decision callback rejects.",
    proof: "core.run_event rejects accept=True outright",
  },
  {
    n: 6,
    title: "Health is asked, not read",
    body: "Readiness comes from a live probe against the machine at mount time, never from a typed field in a file. A contract that says healthy proves nothing.",
    proof: "Arena receipt — probe, asked of the machine at mount",
  },
  {
    n: 7,
    title: "Identity survives the harness",
    body: "A being's identity files hash the same before the mount, after the event, after the harness is removed, and after restart. If they move, the harness was holding something it should not.",
    proof: "Arena receipt — identity files, before and after — removal_round.py",
  },
  {
    n: 8,
    title: "Removal is real removal",
    body: "Take the contract out of the being's house and the harness cannot mount it at all. Nothing of the being is cached anywhere else.",
    proof: "removal_round.py — mount without contract refused cleanly",
  },
  {
    n: 9,
    title: "Cognition is temporary and bounded",
    body: "Each event's thinking runs in its own process under a deadline the harness owns. Overrun is killed, and the event's working state is purged on the way out.",
    proof: "Arena receipt — event state purged — the deadline lives in lifecycle.py",
  },
  {
    n: 10,
    title: "Universal means universal",
    body: "The same unmodified package carries a being written in Python and a being written in TypeScript, with two unrelated consciences. If it only fits the house that built it, it is not a universal harness.",
    proof: "two beings in the Arena — module hashes identical across both houses",
  },
  {
    n: 11,
    title: "Nothing is presented until it is proved",
    body: "No claim leaves this rack that has not been run against the thing itself. The paper says what the receipts say, and nothing further.",
    proof: "every mandate above names what proves it",
  },
];

export const HARNESS_LIMITS = [
  "It does not make a model honest. Wrong reasoning can arrive inside a perfectly bounded event, and the being still has to decide well.",
  "Process exit is an isolation boundary, not hardware erasure. Caller-held receipts, operating-system buffers and a remote provider's own logs may retain data; the harness says so rather than claiming zeroization.",
  "It is not a semantic prompt-injection firewall. Field, type and known-pattern checks cannot find every instruction hidden in prose, so the being's owner selects what is disclosed.",
  "The default conscience is substring matching, deliberately broad. It will refuse innocent text that contains a prohibited phrase — a false refusal costs one event, a missed prohibition costs the being its word.",
  "Health and readiness come from the being's own probe. They are not diagnosed independently.",
  "Custom tools, providers and callbacks are trusted in-process extension points, not sandboxes.",
  "The local preview service is for one trusted machine, not a multi-user service.",
];
