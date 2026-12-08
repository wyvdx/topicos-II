import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

import pytest
import requests

ROOT_DIR = Path(__file__).resolve().parents[2]
FIXTURES_DIR = ROOT_DIR / "test_fixtures"

MOCK_PORT = int(os.environ.get("TEST_LANGGRAPH_PORT", "2124"))
FRONTEND_PORT = int(os.environ.get("TEST_FRONTEND_PORT", "3100"))

LANGGRAPH_URL = os.environ.get("LANGGRAPH_BASE_URL", f"http://127.0.0.1:{MOCK_PORT}")
FRONTEND_URL = os.environ.get("FRONTEND_BASE_URL", f"http://127.0.0.1:{FRONTEND_PORT}")


def wait_until_ready(url: str, timeout: float = 60.0) -> None:
    end_time = time.monotonic() + timeout
    last_error = None
    while time.monotonic() < end_time:
        try:
            response = requests.get(url, timeout=2)
            if response.status_code < 500:
                return
        except Exception as error:
            last_error = error
        time.sleep(0.5)
    raise RuntimeError(f"Service at {url} did not respond in {timeout}s: {last_error}")


def stop_process(proc: subprocess.Popen) -> None:
    if proc.poll() is not None:
        return
    if sys.platform == "win32":
        subprocess.run(
            ["taskkill", "/F", "/T", "/PID", str(proc.pid)],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=False,
        )
    else:
        proc.terminate()
        try:
            proc.wait(timeout=10)
        except subprocess.TimeoutExpired:
            proc.kill()


@pytest.fixture(scope="session")
def test_fixtures_dir() -> Path:
    subprocess.run(
        ["node", str(ROOT_DIR / "tests" / "support" / "generate-fixtures.mjs")],
        cwd=str(ROOT_DIR),
        check=True,
    )
    return FIXTURES_DIR


@pytest.fixture(scope="session", autouse=True)
def running_servers(test_fixtures_dir: Path):
    processes = []
    use_external = os.environ.get("EXTERNAL_SERVERS", "").lower() in ("1", "true", "yes")

    if not use_external:
        mock_env = os.environ.copy()
        mock_env["MOCK_LANGGRAPH_PORT"] = str(MOCK_PORT)
        mock_env["MOCK_LANGGRAPH_HOST"] = "127.0.0.1"
        mock_proc = subprocess.Popen(
            ["node", str(ROOT_DIR / "tests" / "support" / "mock-langgraph-server.mjs")],
            cwd=str(ROOT_DIR),
            env=mock_env,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        processes.append(mock_proc)
        wait_until_ready(f"{LANGGRAPH_URL}/ok", timeout=20.0)

        fe_env = os.environ.copy()
        fe_env["NEXT_PUBLIC_LANGGRAPH_API_URL"] = LANGGRAPH_URL
        fe_env["LANGGRAPH_INGESTION_ASSISTANT_ID"] = "ingestion_graph"
        fe_env["LANGGRAPH_RETRIEVAL_ASSISTANT_ID"] = "retrieval_graph"
        fe_env["LANGCHAIN_API_KEY"] = "test-mock-api-key"
        fe_env["NEXT_TELEMETRY_DISABLED"] = "1"

        npx_name = "npx.cmd" if sys.platform == "win32" else "npx"
        npx_cmd = shutil.which(npx_name) or "npx"
        fe_proc = subprocess.Popen(
            [npx_cmd, "next", "dev", "-p", str(FRONTEND_PORT), "-H", "127.0.0.1"],
            cwd=str(ROOT_DIR / "frontend"),
            env=fe_env,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        processes.append(fe_proc)
        wait_until_ready(FRONTEND_URL, timeout=90.0)

    yield {"frontend_url": FRONTEND_URL, "langgraph_url": LANGGRAPH_URL}

    for proc in reversed(processes):
        stop_process(proc)


@pytest.fixture(scope="session")
def frontend_url(running_servers) -> str:
    return running_servers["frontend_url"]


@pytest.fixture(scope="session")
def langgraph_url(running_servers) -> str:
    return running_servers["langgraph_url"]


@pytest.fixture(autouse=True)
def reset_backend_state(langgraph_url: str):
    response = requests.post(f"{langgraph_url}/__test__/reset", timeout=5)
    assert response.status_code == 200
    yield


def parse_sse_events(raw_text: str) -> list[dict]:
    events = []
    for line in raw_text.splitlines():
        if line.startswith("data: "):
            try:
                events.append(json.loads(line[6:]))
            except json.JSONDecodeError:
                continue
    return events
