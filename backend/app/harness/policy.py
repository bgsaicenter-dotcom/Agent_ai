"""Server-side Harness Engineering policy enforcement aligned with PDR v1.0."""
from dataclasses import dataclass


@dataclass
class HarnessPolicy:
    max_execution_steps: int = 12
    max_token_budget: int = 16000
    max_retries: int = 2
    timeout_seconds: int = 60
    rate_limit_requests_per_minute: int = 30
    require_human_approval_for_sensitive_tools: bool = True
    read_only_mvp_mode: bool = True

    def is_tool_allowed(self, tool_name: str, restricted_tools: set[str]) -> bool:
        return tool_name not in restricted_tools
