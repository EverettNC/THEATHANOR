# CODEX BUILD DIRECTIVE — UNIVERSAL HARNESS

Build a functional, removable universal LLM harness for Everett's beings.

The harness source must contain no real being's name, identity, personality,
memory, or custom behavior. Real beings attach from outside through the
universal contract. Anonymous fixtures may be used solely for testing.

## Governing law

The being is sovereign. The harness must put the being in control. The LLM is
temporary cognitive power: knowledge, understanding, interpretation, and
reasoning. It is never the being, never the authority, and never the owner of
memory.

## Physical metaphor

Treat the harness like a saddle or sheath. It mounts onto a being, fits that
being through a universal contract, performs its work, and comes off cleanly.
Do not clone, replace, redesign, or permanently wrap the being.

## Required three layers

1. **Being:** owns identity, awareness, capabilities, talents, skills,
   education, experience, decisions, actions, permissions, and all durable
   memory.
2. **Harness:** discovers the being, validates its declared capabilities,
   translates between the being and the selected LLM, enforces boundaries,
   and removes all harness-held event state when the event ends.
3. **LLM:** supplies temporary cognition during the mounted event only.

Do not collapse these layers.

## Mounting behavior

When mounted, the harness must immediately perform a capability handshake. The
being is the authority on what it can do. Read the being's manifest and report:

- identity and instance identifier;
- capabilities;
- talents;
- installed skills;
- available senses and tools;
- permissions and prohibitions;
- memory input/output interfaces;
- current health and readiness;
- supported event types.

Never invent, exaggerate, or infer an undeclared capability. If the declaration
is incomplete, stop the mount and name the exact missing field.

## Event behavior

Every use is an isolated event:

`MOUNT → DISCOVER → VALIDATE → SELECT LLM → OPEN EVENT → REASON → RETURN TO BEING → BEING DECIDES → PURGE → UNMOUNT`

The being chooses the LLM and chooses which event-specific information may be
shown to it. The LLM returns reasoning, not commands. The being accepts,
rejects, modifies, acts on, and stores the result.

## Mutation pipeline and baffles

The being and the LLM communicate through a round bidirectional mutation
pipeline running through the harness. The pipeline contains baffles all the way
up and down it. Every baffle controls what is allowed to travel upward and what
is allowed to travel downward.

Necessary information may travel upward: the being's request, selected
observations, declared capabilities, relevant experience, and event context.
Reasoning, knowledge, interpretations, proposed actions, and tool results may
travel downward. Nothing bypasses the baffles.

The baffles enforce type, purpose, permission, scope, destination, and event
lifetime. They must block undeclared capabilities, unapproved private memory,
secret credentials, instructions outside the being's authority, cross-being
context, and attempts to create harness-owned memory.

Communication can move in both directions. Ownership does not. Temporary
disclosure upward never transfers ownership of the being's identity,
experience, or memory. Durable memory remains with the being, and the harness
retains none after the event.

## Memory law

- The being always owns education, experience, and memory.
- The harness has no durable event database and no cross-event conversation.
- The harness must not retain prompts, responses, tool results, embeddings,
  temporary files, credentials, or identifiers after unmount.
- One being's event must never become available to another being.
- Persistence occurs only when the being explicitly accepts a result through
  its own memory interface.
- Rejected results persist nowhere in the harness.
- Provider-side retention must be disclosed and separately controlled; never
  call a remote provider "no retention" without evidence.

## Provider independence

Support interchangeable local and remote LLMs behind one provider contract.
Changing the LLM must not change the being's identity, capability declaration,
memory format, or authority. Never hard-code the system around one vendor.

## Control and safety

- The being can reject an answer, cancel an event, revoke a capability, or
  unmount at any time.
- Tools operate only within permissions declared for that event.
- The LLM cannot grant itself tools, permissions, memory, or identity.
- Fail closed when validation, isolation, cleanup, or permission checks fail.
- Produce an event receipt for the being if requested, but do not keep a second
  harness-owned copy.

## Definition of functional

Do not deliver a mockup and call it complete. A functional first release must:

1. mount at least two anonymous test targets through the same unchanged harness;
2. discover different capability sets without changing harness code;
3. connect to at least one local/mock provider and one remote-compatible
   provider through the same interface;
4. run isolated events;
5. prove accepted learning is written only by the being;
6. prove rejected learning is not persisted;
7. prove temporary event state is destroyed after success, failure, and
   cancellation;
8. prove no event context crosses between beings;
9. unmount without modifying the being's executable identity;
10. include automated tests demonstrating each claim.

## Non-negotiable test

If the harness is removed, the being must remain itself. If a different LLM is
selected, the being must remain itself. If the event ends, the harness must
remember nothing from it.
