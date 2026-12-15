"""Backend-managed stdio MCP server registry (never executed in browser)."""
from dataclasses import dataclass


@dataclass(frozen=True)
class StdioServerSpec:
    slug: str
    command: str
    args: tuple[str, ...]
