from fastapi.testclient import TestClient
from backend.app.database.research_repository import create_research_run, get_research_run
from backend.app.main import app
from backend.app.services import llm


def test_restart_preserves_finished_and_marks_interrupted():
    ids = [create_research_run("Example", "", "", 0, status)
           for status in ("queued", "running", "completed", "failed")]
    with TestClient(app):
        assert [get_research_run(i)["status"] for i in ids] == [
            "failed", "failed", "completed", "failed"
        ]
        assert "restarted" in get_research_run(ids[0])["critique"]


def test_generation_limits(monkeypatch):
    monkeypatch.setattr(llm.genai, "Client", lambda **kwargs: kwargs["http_options"])
    options = llm.get_client.__wrapped__()
    assert options.timeout == 60000
    assert options.retry_options.attempts == 2
    assert 429 not in options.retry_options.http_status_codes
