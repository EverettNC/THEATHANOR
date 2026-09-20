"""Anonymous being-owned adapters, confined to tests; not shipped in the package."""
import json

from harness.decision import BeingDecision


def contract_fields():
    return {
        "being_id": "anonymous-fixture", "senses": [], "tools": [], "prohibitions": [],
        "memory_interfaces": {"input": [], "output": ["accepted_learning"]},
        "health": "healthy", "readiness": "ready", "supported_event_types": ["reasoning"],
    }


def owner_callbacks(being):
    def remember(event_id, request, response):
        being.memory_sink.parent.mkdir(parents=True, exist_ok=True)
        with being.memory_sink.open("a", encoding="utf-8") as stream:
            stream.write(json.dumps({"event_id": event_id, "request": request,
                                     "accepted_learning": response}) + "\n")
    return {"decide": lambda offer: BeingDecision.accept(), "remember": remember}
