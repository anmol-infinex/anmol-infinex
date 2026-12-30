"""Shortest dependency paths from a CycloneDX JSON application root."""
from collections import deque


def run(data):
    bom = data["bom"]
    if bom["bomFormat"] != "CycloneDX":
        raise ValueError("expected CycloneDX")
    root = bom["metadata"]["component"]["bom-ref"]
    nodes = {root: "application"}
    for item in bom["components"]:
        ref = item["bom-ref"]
        if ref in nodes or item.get("components"):
            raise ValueError("duplicate or nested component")
        nodes[ref] = item["purl"]
    graph = {}
    for edge in bom["dependencies"]:
        ref, children = edge["ref"], edge.get("dependsOn", [])
        if ref in graph or ref not in nodes or not isinstance(children, list) or set(children) - nodes.keys():
            raise ValueError("inconsistent dependency graph")
        graph[ref] = children
    parent = {root: None}
    queue = deque([root])
    while queue:
        current = queue.popleft()
        for child in graph.get(current, []):
            if child not in parent:
                parent[child] = current
                queue.append(child)
    findings = []
    for ref, package in nodes.items():
        if ref == root or package not in data["advisories"]:
            continue
        path = []
        cursor = ref if ref in parent else None
        while cursor is not None:
            path.append(cursor)
            cursor = parent[cursor]
        findings.append(dict(package=package, advisory=data["advisories"][package],
                             path=path[::-1], scope="unknown" if not path else
                             "direct" if len(path) == 2 else "transitive"))
    return {"matches": findings, "missing_edges_for": sorted(nodes.keys() - graph.keys())}
