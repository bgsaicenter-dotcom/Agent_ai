"""LangGraph multi-agent orchestration graph interface."""
from typing import TypedDict


class OrchestrationState(TypedDict):
    objective: str
    selected_agent: str
    step_count: int
    requires_approval: bool


async def run_orchestration_turn(objective: str) -> OrchestrationState:
    return {
        "objective": objective,
        "selected_agent": "supervisor",
        "step_count": 0,
        "requires_approval": False,
    }
