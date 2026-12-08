import re
from pathlib import Path

import pytest
import requests

UUID_RE = re.compile(
    r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", re.I
)


def upload_files(frontend_url: str, items: list[tuple[str, Path, str]]) -> requests.Response:
    handles = []
    try:
        payload = []
        for filename, file_path, mime in items:
            handle = open(file_path, "rb")
            handles.append(handle)
            payload.append(("files", (filename, handle, mime)))
        return requests.post(f"{frontend_url}/api/ingest", files=payload, timeout=30)
    finally:
        for handle in handles:
            handle.close()


def get_doc_count(langgraph_url: str) -> int:
    response = requests.get(f"{langgraph_url}/__test__/documents", timeout=5)
    assert response.status_code == 200
    return response.json()["count"]


@pytest.mark.ingest
class TestIngestEndpoint:
    def test_ct001_upload_valid_pdf(self, frontend_url: str, langgraph_url: str, test_fixtures_dir: Path):
        resp = upload_files(frontend_url, [("cafe.pdf", test_fixtures_dir / "cafe.pdf", "application/pdf")])
        assert resp.status_code == 200
        body = resp.json()
        assert body["message"] == "Documents ingested successfully"
        assert UUID_RE.match(body["threadId"])
        assert get_doc_count(langgraph_url) >= 1

    def test_ct002_reject_non_pdf_mime_type(self, frontend_url: str, langgraph_url: str, test_fixtures_dir: Path):
        resp = upload_files(frontend_url, [("arquivo.txt", test_fixtures_dir / "arquivo.txt", "text/plain")])
        assert resp.status_code == 400
        assert "Only PDF files are allowed" in resp.json()["error"]
        assert get_doc_count(langgraph_url) == 0

    def test_ct003_reject_corrupted_pdf(self, frontend_url: str, langgraph_url: str, test_fixtures_dir: Path):
        resp = upload_files(frontend_url, [("falso.pdf", test_fixtures_dir / "falso.pdf", "application/pdf")])
        assert resp.status_code == 500
        assert "No valid documents extracted" in resp.json()["error"]
        assert get_doc_count(langgraph_url) == 0

    def test_ct005_four_pdfs_below_limit(self, frontend_url: str, langgraph_url: str, test_fixtures_dir: Path):
        items = [(f"doc_{i}.pdf", test_fixtures_dir / f"doc_{i}.pdf", "application/pdf") for i in range(1, 5)]
        resp = upload_files(frontend_url, items)
        assert resp.status_code == 200
        assert resp.json()["message"] == "Documents ingested successfully"
        assert get_doc_count(langgraph_url) == 4

    def test_ct006_five_pdfs_at_limit(self, frontend_url: str, langgraph_url: str, test_fixtures_dir: Path):
        items = [(f"doc_{i}.pdf", test_fixtures_dir / f"doc_{i}.pdf", "application/pdf") for i in range(1, 6)]
        resp = upload_files(frontend_url, items)
        assert resp.status_code == 200
        assert resp.json()["message"] == "Documents ingested successfully"
        assert get_doc_count(langgraph_url) == 5

    def test_ct007_six_pdfs_above_limit(self, frontend_url: str, langgraph_url: str, test_fixtures_dir: Path):
        items = [(f"doc_{i}.pdf", test_fixtures_dir / f"doc_{i}.pdf", "application/pdf") for i in range(1, 7)]
        resp = upload_files(frontend_url, items)
        assert resp.status_code == 400
        assert "Maximum 5 files allowed" in resp.json()["error"]
        assert get_doc_count(langgraph_url) == 0

    def test_ct008_pdf_9_9mb_below_size_limit(self, frontend_url: str, langgraph_url: str, test_fixtures_dir: Path):
        resp = upload_files(
            frontend_url,
            [("size_9_9mb.pdf", test_fixtures_dir / "size_9_9mb.pdf", "application/pdf")],
        )
        assert resp.status_code == 200
        assert get_doc_count(langgraph_url) == 1

    @pytest.mark.xfail(
        strict=True,
        reason="BUG-001 aberto: route.ts usa > em vez de >= e aceita arquivo de 10 MB exatos",
    )
    def test_ct009_pdf_exact_10mb_should_be_rejected_bug001(
        self, frontend_url: str, langgraph_url: str, test_fixtures_dir: Path
    ):
        resp = upload_files(
            frontend_url,
            [("size_10_0mb_exact.pdf", test_fixtures_dir / "size_10_0mb_exact.pdf", "application/pdf")],
        )
        assert resp.status_code == 400
        assert "less than 10MB" in resp.json()["error"]
        assert get_doc_count(langgraph_url) == 0

    def test_ct010_pdf_10_1mb_above_size_limit(self, frontend_url: str, langgraph_url: str, test_fixtures_dir: Path):
        resp = upload_files(
            frontend_url,
            [("size_10_1mb.pdf", test_fixtures_dir / "size_10_1mb.pdf", "application/pdf")],
        )
        assert resp.status_code == 400
        assert "less than 10MB" in resp.json()["error"]
        assert get_doc_count(langgraph_url) == 0

    def test_ct013_empty_payload_without_files(self, frontend_url: str):
        resp = requests.post(
            f"{frontend_url}/api/ingest",
            files={"other": (None, "empty")},
            timeout=15,
        )
        assert resp.status_code == 400
        assert resp.json()["error"] == "No files provided"

    @pytest.mark.xfail(
        strict=True,
        reason="BUG-002 aberto: /api/ingest nao informa arquivos rejeitados em lote misto",
    )
    def test_ct014_mixed_batch_should_report_partial_failure_bug002(
        self, frontend_url: str, langgraph_url: str, test_fixtures_dir: Path
    ):
        items = [
            (f"doc_{i}.pdf", test_fixtures_dir / f"doc_{i}.pdf", "application/pdf")
            for i in range(1, 5)
        ]
        items.append(("falso.pdf", test_fixtures_dir / "falso.pdf", "application/pdf"))

        resp = upload_files(frontend_url, items)
        assert resp.status_code == 200
        assert get_doc_count(langgraph_url) == 4
        body = resp.json()
        assert "failedFiles" in body and "falso.pdf" in body["failedFiles"]

    def test_ct015_all_corrupted_batch_rejected(self, frontend_url: str, langgraph_url: str, test_fixtures_dir: Path):
        items = [
            ("falso1.pdf", test_fixtures_dir / "falso1.pdf", "application/pdf"),
            ("falso2.pdf", test_fixtures_dir / "falso2.pdf", "application/pdf"),
        ]
        resp = upload_files(frontend_url, items)
        assert resp.status_code == 500
        assert "No valid documents extracted" in resp.json()["error"]
        assert get_doc_count(langgraph_url) == 0
