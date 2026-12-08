from pathlib import Path

import pytest
import requests

from conftest import parse_sse_events


def create_thread(langgraph_url: str) -> str:
    resp = requests.post(f"{langgraph_url}/threads", json={}, timeout=10)
    assert resp.status_code == 200
    return resp.json()["thread_id"]


def upload_cafe_pdf(frontend_url: str, test_fixtures_dir: Path) -> None:
    with open(test_fixtures_dir / "cafe.pdf", "rb") as file_handle:
        resp = requests.post(
            f"{frontend_url}/api/ingest",
            files=[("files", ("cafe.pdf", file_handle, "application/pdf"))],
            timeout=30,
        )
    assert resp.status_code == 200


def find_retrieve_events(events: list[dict]) -> list[dict]:
    found = []
    for event in events:
        is_update = event.get("event") == "updates"
        data = event.get("data")
        if is_update and isinstance(data, dict) and "retrieveDocuments" in data:
            found.append(event)
    return found


@pytest.mark.chat
class TestChatEndpoint:
    def test_ct016_missing_message_returns_400(self, frontend_url: str, langgraph_url: str):
        thread_id = create_thread(langgraph_url)
        resp = requests.post(
            f"{frontend_url}/api/chat",
            json={"threadId": thread_id},
            timeout=15,
        )
        assert resp.status_code == 400
        assert resp.json()["error"] == "Message is required"

    def test_missing_thread_id_returns_400(self, frontend_url: str):
        resp = requests.post(
            f"{frontend_url}/api/chat",
            json={"message": "Ola"},
            timeout=15,
        )
        assert resp.status_code == 400
        assert resp.json()["error"] == "Thread ID is required"

    def test_ct017_invalid_thread_returns_controlled_error(self, frontend_url: str):
        resp = requests.post(
            f"{frontend_url}/api/chat",
            json={"message": "Pergunta teste", "threadId": "00000000-0000-0000-0000-000000000000"},
            timeout=15,
        )
        if resp.status_code == 200:
            events = parse_sse_events(resp.text)
            assert any("error" in event for event in events)
            assert not any(event.get("event") == "messages/partial" for event in events)
        else:
            assert resp.status_code in (404, 500)
            assert "error" in resp.json()

    def test_ct012_single_char_message_streams_sse(self, frontend_url: str, langgraph_url: str):
        thread_id = create_thread(langgraph_url)
        resp = requests.post(
            f"{frontend_url}/api/chat",
            json={"message": "a", "threadId": thread_id},
            timeout=20,
        )
        assert resp.status_code == 200
        assert "text/event-stream" in resp.headers.get("Content-Type", "")
        events = parse_sse_events(resp.text)
        partials = [e for e in events if e.get("event") == "messages/partial"]
        assert len(partials) >= 1
        assert partials[-1]["data"][-1]["type"] == "ai"
        assert len(partials[-1]["data"][-1]["content"]) > 0

    def test_ct004_general_query_routes_directly_without_sources(
        self, frontend_url: str, langgraph_url: str, test_fixtures_dir: Path
    ):
        upload_cafe_pdf(frontend_url, test_fixtures_dir)
        thread_id = create_thread(langgraph_url)
        resp = requests.post(
            f"{frontend_url}/api/chat",
            json={"message": "Quem foi Machado de Assis?", "threadId": thread_id},
            timeout=20,
        )
        assert resp.status_code == 200
        assert "text/event-stream" in resp.headers.get("Content-Type", "")
        events = parse_sse_events(resp.text)
        assert find_retrieve_events(events) == []
        partials = [e for e in events if e.get("event") == "messages/partial"]
        assert len(partials) >= 1

    def test_ct018_contextual_query_triggers_rag_and_returns_sources(
        self, frontend_url: str, langgraph_url: str, test_fixtures_dir: Path
    ):
        upload_cafe_pdf(frontend_url, test_fixtures_dir)
        thread_id = create_thread(langgraph_url)
        resp = requests.post(
            f"{frontend_url}/api/chat",
            json={"message": "O que o documento diz sobre o cafe no Brasil?", "threadId": thread_id},
            timeout=20,
        )
        assert resp.status_code == 200
        assert "text/event-stream" in resp.headers.get("Content-Type", "")
        events = parse_sse_events(resp.text)
        retrieve_events = find_retrieve_events(events)
        assert len(retrieve_events) == 1

        docs = retrieve_events[0]["data"]["retrieveDocuments"]["documents"]
        assert 1 <= len(docs) <= 5
        assert any("cafe.pdf" in str(doc.get("metadata", {})) for doc in docs)

        partials = [e for e in events if e.get("event") == "messages/partial"]
        assert len(partials) >= 2
        assert "cafe" in partials[-1]["data"][-1]["content"].lower()

    def test_ct019_empty_database_routes_directly_without_sources(
        self, frontend_url: str, langgraph_url: str
    ):
        thread_id = create_thread(langgraph_url)
        resp = requests.post(
            f"{frontend_url}/api/chat",
            json={"message": "Faca um resumo do documento enviado", "threadId": thread_id},
            timeout=20,
        )
        assert resp.status_code == 200
        events = parse_sse_events(resp.text)
        assert find_retrieve_events(events) == []
        partials = [e for e in events if e.get("event") == "messages/partial"]
        assert len(partials) >= 1
