from app.agents.conversational_router import load_conversation_dataset, route_turn_intent


def test_dataset_loads_examples_and_controls() -> None:
    dataset = load_conversation_dataset()
    assert len(dataset.get("examples", [])) >= 14
    assert len(dataset.get("control_intents", [])) >= 3


def test_voice_control_intents_bypass_rag() -> None:
    stop = route_turn_intent("Stop speaking")
    assert stop.pipeline == "voice_control"
    assert stop.control_action == "cancel_active_audio_and_generation"

    repeat = route_turn_intent("Repeat that")
    assert repeat.pipeline == "voice_control"
    assert repeat.control_action == "replay_last_assistant_response"

    mute = route_turn_intent("Mute yourself")
    assert mute.pipeline == "voice_control"
    assert mute.control_action == "disable_audio_output"


def test_general_conversation_skips_rag_even_when_docs_exist() -> None:
    greeting = route_turn_intent("Hello, how are you?", has_knowledge_docs=True)
    assert greeting.pipeline == "general_conversation"

    doc_q = route_turn_intent("Summarize my uploaded knowledge base document", has_knowledge_docs=True)
    assert doc_q.pipeline == "knowledge_retrieval"

    mcp_q = route_turn_intent("Check my github issues", allowed_connectors=["github"])
    assert mcp_q.pipeline == "external_mcp"
