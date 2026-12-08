import re

import pytest
import requests

UUID_RE = re.compile(
    r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", re.I
)


@pytest.mark.langgraph
class TestLangGraphBackendEndpoints:
    def test_get_ok_healthcheck(self, langgraph_url: str):
        resp = requests.get(f"{langgraph_url}/ok", timeout=10)
        assert resp.status_code == 200
        body = resp.json()
        assert body["ok"] is True
        assert body["documentsCount"] == 0

    def test_post_threads_creates_thread_with_metadata(self, langgraph_url: str):
        resp = requests.post(
            f"{langgraph_url}/threads",
            json={"metadata": {"suite": "api", "origin": "pytest"}},
            timeout=10,
        )
        assert resp.status_code == 200
        body = resp.json()
        assert UUID_RE.match(body["thread_id"])
        assert body["metadata"] == {"suite": "api", "origin": "pytest"}
        assert body["status"] == "idle"

    def test_get_thread_by_id_success_and_404(self, langgraph_url: str):
        created = requests.post(f"{langgraph_url}/threads", json={}, timeout=10).json()
        thread_id = created["thread_id"]

        ok_resp = requests.get(f"{langgraph_url}/threads/{thread_id}", timeout=10)
        assert ok_resp.status_code == 200
        assert ok_resp.json()["thread_id"] == thread_id

        not_found = requests.get(f"{langgraph_url}/threads/non-existent-id", timeout=10)
        assert not_found.status_code == 404
        assert "not found" in not_found.json()["detail"].lower()

    def test_post_threads_search_filters_and_paginates(self, langgraph_url: str):
        requests.post(f"{langgraph_url}/threads", json={"metadata": {"tag": "alpha"}}, timeout=10)
        requests.post(f"{langgraph_url}/threads", json={"metadata": {"tag": "alpha"}}, timeout=10)
        requests.post(f"{langgraph_url}/threads", json={"metadata": {"tag": "beta"}}, timeout=10)

        filtered = requests.post(
            f"{langgraph_url}/threads/search",
            json={"metadata": {"tag": "alpha"}, "limit": 10, "offset": 0},
            timeout=10,
        )
        assert filtered.status_code == 200
        items = filtered.json()
        assert len(items) == 2
        assert all(item["metadata"]["tag"] == "alpha" for item in items)

        paged = requests.post(
            f"{langgraph_url}/threads/search",
            json={"limit": 1, "offset": 0},
            timeout=10,
        )
        assert paged.status_code == 200
        assert len(paged.json()) == 1

    def test_delete_thread_lifecycle_and_404(self, langgraph_url: str):
        thread_id = requests.post(f"{langgraph_url}/threads", json={}, timeout=10).json()["thread_id"]

        deleted = requests.delete(f"{langgraph_url}/threads/{thread_id}", timeout=10)
        assert deleted.status_code == 200
        assert deleted.json()["deleted"] is True

        after_get = requests.get(f"{langgraph_url}/threads/{thread_id}", timeout=10)
        assert after_get.status_code == 404

        delete_again = requests.delete(f"{langgraph_url}/threads/{thread_id}", timeout=10)
        assert delete_again.status_code == 404

    def test_post_runs_wait_ingestion_success_and_errors(self, langgraph_url: str):
        thread_id = requests.post(f"{langgraph_url}/threads", json={}, timeout=10).json()["thread_id"]

        ok = requests.post(
            f"{langgraph_url}/threads/{thread_id}/runs/wait",
            json={
                "assistant_id": "ingestion_graph",
                "input": {
                    "docs": [
                        {"pageContent": "Texto sobre energia solar", "metadata": {"filename": "solar.pdf"}}
                    ]
                },
            },
            timeout=10,
        )
        assert ok.status_code == 200
        assert ok.json()["ingestedCount"] == 1

        bad = requests.post(
            f"{langgraph_url}/threads/{thread_id}/runs/wait",
            json={"assistant_id": "ingestion_graph", "input": {"docs": []}},
            timeout=10,
        )
        assert bad.status_code == 400

        missing = requests.post(
            f"{langgraph_url}/threads/unknown-thread/runs/wait",
            json={"assistant_id": "ingestion_graph", "input": {"docs": [{"pageContent": "x"}]}},
            timeout=10,
        )
        assert missing.status_code == 404

    def test_post_runs_stream_retrieval_success_and_errors(self, langgraph_url: str):
        thread_id = requests.post(f"{langgraph_url}/threads", json={}, timeout=10).json()["thread_id"]

        requests.post(
            f"{langgraph_url}/threads/{thread_id}/runs/wait",
            json={
                "assistant_id": "ingestion_graph",
                "input": {
                    "docs": [
                        {"pageContent": "O Brasil produz cafe arabica.", "metadata": {"filename": "cafe.pdf"}}
                    ]
                },
            },
            timeout=10,
        )

        stream_resp = requests.post(
            f"{langgraph_url}/threads/{thread_id}/runs/stream",
            json={
                "assistant_id": "retrieval_graph",
                "input": {"query": "O que o documento diz sobre cafe?"},
                "config": {"configurable": {"k": 5}},
            },
            timeout=15,
        )
        assert stream_resp.status_code == 200
        assert "text/event-stream" in stream_resp.headers.get("Content-Type", "")
        assert "event: updates" in stream_resp.text
        assert "retrieveDocuments" in stream_resp.text
        assert "event: messages/partial" in stream_resp.text

        bad = requests.post(
            f"{langgraph_url}/threads/{thread_id}/runs/stream",
            json={"assistant_id": "retrieval_graph", "input": {}},
            timeout=10,
        )
        assert bad.status_code == 400

        missing = requests.post(
            f"{langgraph_url}/threads/unknown-thread/runs/stream",
            json={"assistant_id": "retrieval_graph", "input": {"query": "teste"}},
            timeout=10,
        )
        assert missing.status_code == 404
