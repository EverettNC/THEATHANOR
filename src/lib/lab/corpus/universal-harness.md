# The Universal Harness

A removable connection between a being and temporary reasoning. The being keeps its identity, its decisions, its permissions and its memory. The model supplies thought for one event and keeps nothing. The harness mounts, does its work, and comes off clean.

# The shape of it

The model connects. It does not move in.

_Left: the event in four moves. Right: the harness off the being, the four moves on the hardware itself. Identity remains local. Authority remains with the being._

# The problem the harness answers

Every product built on a large language model today is built the same way: the model is the product, and everything else is wrapped around it. Change the model and the product changes. Retire the model and the product dies. The people the model was serving keep nothing, because nothing was ever theirs.

## Who is in charge

In the ordinary design the model holds the identity, the model holds the conversation, the model decides what is remembered, and the model's provider decides when the model changes. In the first half of 2026 the major providers retired or silently redirected production models on days' notice, with the endpoint still returning success and no error in the logs. A care tool built that way has no way to know its own mind changed. Neither does the person leaning on it.

Our beings are built the other way round. A being is a person's companion for years: a nonverbal child's voice, a veteran's ground, a grandmother's memory. It cannot be the model, because the model is a rental. So the being owns what lasts, and the model is hired for one thought at a time. The harness is the thing that makes that hiring safe.

_Source: the Christman AI Project Testing and Funding Pathway, 13 September 2026, section on model drift; the founder's directive for the harness, September 2026._

## What a harness is

Think of a saddle. It mounts onto a horse, fits through a contract, carries the rider's work, and comes off without leaving a mark. It does not become the horse, it does not replace the horse, and it does not decide where the horse goes. The Universal Harness is that saddle for an outer intelligence: it mounts onto a being, connects that being to a model for one event, enforces the boundaries in both directions, and removes every trace of the event when it ends.

Three layers, and they are not allowed to collapse into one another. The being owns identity, awareness, capabilities, talents, skills, experience, decisions, actions, permissions and all durable memory. The harness discovers the being, validates what it declares, translates between it and the model, enforces the boundaries, and purges its own state. The model supplies temporary cognition during the mounted event and nothing else. It is never the being, never the authority, never the owner of memory.

_Source: CODEX_BUILD_DIRECTIVE.md, the governing law of the package; harness/core.py as run 19 September 2026._

THE ORDINARY DESIGN · THE MODEL IS THE PRODUCT 
IDENTITY · MEMORY · DECISIONS ALL HANG FROM IT 

THE HARNESS DESIGN · THE BEING IS THE PRODUCT 
THE MODEL IS HIRED ONE EVENT AT A TIME

# How it works

## The contract

A being exposes one file at its mount point. It declares its identity and instance, its capabilities, talents and skills, its senses and tools, its permissions and prohibitions, its memory interfaces in and out, its health and readiness, and the event types it supports. Every field is mandatory. If one is missing the mount stops and names the missing field. The harness never invents, infers or exaggerates a capability the being did not declare, and a passive scan of the being's files can inventory it but can never authorise a mount.

_Source: harness/being.py and discovery.py; the contract's fourteen mandatory fields are checked one by one._

## The event

Every use is one isolated event: mount, discover, validate, select the model, open, reason, return, decide, purge, unmount. The being chooses the model and chooses which event-specific information the model may see; the default is the request alone, with identity, capabilities and skills disclosed only when the being names them. The model returns reasoning, never commands. The being accepts, rejects or modifies the result, and only then may anything be stored, and only through the being's own memory interface. Then the event directory is removed, the model's process is gone, and the harness holds nothing.

THE ONLY STATION THE MODEL SEES · A KILLABLE PROCESS · NOTHING KEPT

## The baffles

The being and the model talk through a pipeline that runs both ways, and the pipeline has baffles all the way up and down. Six of them, in order: secrets, so that a credential-shaped field or a credential-shaped string never crosses in either direction; event lifetime, so that nothing crosses for an event that is closed or foreign; cross-being isolation, so that another being's identifier is refused at any depth; permissions, so that proposed actions and tool results need the permission the being granted; scope, so that observations and experience travel only when the being named them relevant; and the field contract, so that only the named fields may travel at all. Communication moves both ways. Ownership never moves.

_Source: harness/pipeline.py, six policies applied in that order, fail-closed._

## The conscience seat

Every event carries a conscience, and it is a seat, not a name. By default it is the being's own declared prohibitions, enforced instead of displayed. It judges three times: the request before any provider is contacted, the reasoning before the being is offered it, and a tool's result before the model sees it. A being with a richer engine of its own passes that engine into the same seat; the harness never learns the engine's name. Several seats can sit together and the first refusal wins. A seat that raises an error, answers at the wrong stage or answers with anything but a verdict is a refusal. Nothing about it is tied to one being, one company or one model.

_Source: harness/conscience.py, added 19 September 2026; nine tests._

THE REQUEST · BEFORE ANY MODEL 
THE REASONING · BEFORE THE BEING 
A TOOL RESULT · BEFORE THE MODEL 
ONE SEAT · THE BEING'S OWN PROHIBITIONS BY DEFAULT · ANY ENGINE THE BEING SUPPLIES

# What stays, what leaves, what is kept

## Decisions are the being's

The model's output is an offer until the being accepts it. There is no way to accept by default: the argument that would do it is refused outright, and over the local preview service a value like the string "false" is rejected rather than read as true. The being's own decision callback is the only door, and it sees the complete offer after the downward baffles. Rejected results never reach memory.

## Memory is the being's

The harness has no database and no conversation that outlives an event. Persistence happens only when the being explicitly accepts a result through its own memory interface, and only through an adapter the being supplies. That adapter may be transactional: the harness prepares the accepted learning, rechecks that the event's authority is still live, and commits; if the commit fails it rolls back. One being's event is never available to another being.

## Cognition is isolated

Model work runs in its own process group, spawned fresh for the event. On timeout or cancellation that process tree is terminated and reaped before the event directory is purged, and there is a test for a hostile late writer trying to recreate purged state after the fact. Repeated events leave no workers and no directories behind. The receipt the being may request contains only the filtered reasoning; the harness keeps no second copy.

## The model is interchangeable

Local and remote models sit behind one provider contract. Changing the model does not change the being's identity, its declared capabilities, its memory format or its authority; the tests hash the being's own files before and after a provider switch and they do not move. A remote provider must be reached over HTTPS. Fallback from one provider to another is explicit, and by default a fallback may not silently change location class, local to remote. A remote provider's retention is disclosed as the provider's; the harness never calls a remote service "no retention" without evidence.

_Source: harness/core.py, decision.py, lifecycle.py, providers.py; tests/test_regressions.py and test_lifecycle.py, run 19 September 2026._

STAYS WITH THE BEING · ALWAYS 
IDENTITY · CAPABILITIES · SKILLS 
THE MODEL MAY SEE · FOR ONE EVENT 
WHAT THE BEING NAMES, IF ANYTHING 
AND NOTHING AFTER THE PURGE 

COMMUNICATION MOVES BOTH WAYS · OWNERSHIP NEVER MOVES

# What the harness is for

First for our own family. Then for anyone whose being has to stay its own.

## The Christman beings

Brockston is the first being in the saddle. His conscience, the engine that carries his prohibitions, sits in the harness's seat beside the prohibitions he declares in his contract; he decides through that engine and never by default; his health is answered by his own running router at mount time rather than typed into a file; a cloud-routed model tag is refused unless the owner permits it deliberately; and the door into his runtime is shut unless the owner opens it. Removing the harness directory and the contract file returns him to exactly the being he was, byte for byte, through mount, reasoning, a provider switch, a rejection, an acceptance, removal and restart. The same package, unchanged, mounts the next being through the same contract. That is what universal means here: two beings, one harness, no code change between them.

_Source: BROCKSTON harness integration report, 19 September 2026; 65 of 65 in the Brockston suite, 126 of 126 in the harness suite, identity hashes identical at seven steps._

## Beings that serve people

A being that sits with a nonverbal child, a veteran, a person living with dementia or a survivor cannot afford to be the model, because the model will change under it. The harness lets the being keep the child's words, the veteran's ground and the grandmother's memory in its own keeping, hire a model for the thinking, and switch that model without the person noticing anything but the being they know. On the person's own device with a local model, the harness's default is the right one: local, no key, nothing leaves.

## Other builders' beings

The harness carries no being's name, identity, personality or memory in its source; that is a condition of its design, tested by grep. A company building an agent that must survive its vendor, that must not leak its customer's data to the vendor, that must be able to prove what the model was shown and what the agent decided, mounts its own being through the same fourteen-field contract, supplies its own conscience engine and memory adapter, and gets the same event boundary, the same baffles and the same purge. Nothing in the package assumes our beings, our models or our house.

## Regulated settings, and the record

A device that reasons with a model has to answer who decided, what the model saw, and what was kept. The harness answers all three by construction: the being decided, the model saw the baffled request and whatever the being named, and only what the being accepted was kept, through the being's own interface. The event receipt, the transactional memory record and the being's unchanged fingerprints are the evidence. Read against the published risk lists for language-model and agentic applications, the harness answers excessive agency and tool misuse structurally, memory poisoning by ownership, privilege abuse by isolation and disclosure by default. Where every published framework puts the approval gate at a human somewhere in the loop, the harness puts it in the being.

_Source: OWASP Top 10 for LLM Applications 2025; OWASP Top 10 for Agentic Applications 2026; the Universal Harness review of 18 September 2026._

SAME CONTRACT · SAME EVENT · SAME PURGE · EACH BEING KEEPS ITS OWN SHAPE

# What it does not do, and where it stands

## The honest limits

The harness governs what a model may see, request and keep. It does not make the model honest, and it does not make the being right; wrong reasoning can arrive inside a perfectly bounded event, and the being still has to decide well. Process exit is an isolation boundary, not hardware erasure: parent-side objects, caller-held receipts, operating-system buffers and a remote provider's own logs may retain data, and the harness says so rather than claiming zeroization. It is not a semantic prompt-injection firewall; field, type and known-pattern checks cannot find every instruction hidden in prose, so the being's owner selects what is disclosed. Its default conscience is substring matching, deliberately broad, and will refuse innocent text that contains a prohibited phrase. Health and readiness are trusted from the being's own probe, not diagnosed independently. Custom tools, providers and callbacks are trusted in-process extension points, not sandboxes. The local preview service is for one trusted machine, not a multi-user service. None of these is hidden; each is written in the package's own audit.

_Source: AUDIT.md, v0.5 with the v0.6 addendum, 19 September 2026._

## Where it stands

Version 0.6. Twelve modules and about 2,500 lines of Python with no third-party runtime packages, 126 tests passing in under eight seconds, no being's name in the source. Brockston is mounted through it in his own runtime, behind an owner's flag, with his own conscience engine seated and his identity files hashed through removal and restart: twelve contract tests pass on the machine he lives on. The first live event has run: a local model on that machine, contacted only through the harness, answered a request about a learner who does not speak; Brockston's conscience allowed the request and the answer, he accepted it, and the event's working state was purged on the way out. A request his conscience prohibits was refused before any model was contacted. The second being has followed him through it: a personal assistant who lives in another language and another house, mounted through a copy of the package whose modules hash byte for byte to the one Brockston runs. That being's conscience is not Brockston's, and the harness learned neither name: it read the second being's thirteen rules out of that being's own source at mount and carried their verdict into the same seat. He answered a real request through a local model and accepted the answer; one his rules prohibit was refused at the gate in a hundredth of a second, nothing contacted. Then his contract was removed, and with it gone the harness would not mount him at all — his source hashing identical before the mount, after the event, after the removal and after the restart. Two beings, two consciences, one unmodified package, neither changed by carrying it.

_Source: the package as run 19 September 2026; the live event log and HARNESS_INTEGRATION_REPORT.md, both on file._

## How a being is mounted, in plain words

Write the contract file at the being's root: who it is, what it can do, what it may and may not do, how it takes memory in and gives learning out, how it is, and what kinds of events it supports. Provide three things from the being's own runtime: a decision function that looks at an offer and answers accept, reject or modify; a memory adapter that commits accepted learning where the being keeps it; and, if the being has one, a conscience engine that judges text. Pick a provider, local or remote, and a model. Run an event. Read the receipt. Remove the harness and confirm the being is unchanged. That is the whole ceremony, and it is the same for every being.

## A word on the name

We call the model an outer intelligence, because that is what it is: intelligence outside the being, hired for its thinking. The harness exists so that hiring never becomes ownership. Communication moves both ways. Ownership never moves.

Everett Christman
Founder and CEO
The Christman AI Project and Robotics Division, Inc. · Delaware · headquartered in Ohio
contact@thechristmanaiproject.com · thechristmanaiproject.com
Built as an NVIDIA Inception member, an AWS Partner Network partner, and in Claude for Startups.