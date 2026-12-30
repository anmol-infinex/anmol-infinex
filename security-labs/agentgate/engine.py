"""Authorize proposed support-agent calls against server-owned context."""
from dataclasses import dataclass
import re
from threading import Lock


@dataclass(frozen=True)
class Session:
    tenant: str
    role: str
    assigned: frozenset[str]


class Gate:
    def __init__(self, session: Session):
        self.session = session
        self._pending = set()
        self._lock = Lock()

    def approve(self, ticket, status):
        """Trusted application callback only. Never expose as a model tool."""
        with self._lock:
            self._pending.add((ticket, status))

    def decide(self, call):
        if not isinstance(call, dict) or not all(type(v) is str for v in call.values()):
            return "deny:malformed"
        tool = call.get("tool")
        fields = {"ticket.read": {"ticket"}, "ticket.update": {"ticket", "status"}}
        if tool not in fields or set(call) != fields[tool] | {"tool"}:
            return "deny:schema"
        ticket = call["ticket"]
        if not re.fullmatch(r"[a-z0-9]+/[0-9]+", ticket):
            return "deny:format"
        s = self.session
        if ticket.split("/")[0] != s.tenant or ticket not in s.assigned:
            return "deny:scope"
        if s.role not in ("reader", "operator"):
            return "deny:role"
        if tool == "ticket.read":
            return "allow:read"
        if s.role != "operator" or call["status"] not in ("open", "closed"):
            return "deny:write"
        key = ticket, call["status"]
        with self._lock:
            if key not in self._pending:
                return "hold:approval"
            self._pending.remove(key)
            return "allow:approved"


def run(data):
    gate = Gate(Session("blue", "operator", frozenset({"blue/17"})))
    return [gate.decide(c) for c in data]
