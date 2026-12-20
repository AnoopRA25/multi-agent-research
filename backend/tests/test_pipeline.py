from types import SimpleNamespace

from fastapi.testclient import TestClient

from backend.app.main import app
from backend.app.services import llm
from backend.app.agents import researcher
from backend.app.database.research_repository import create_research_run

client = TestClient(app)


def test_graph_through_api(monkeypatch):
    answers = iter(["first\nsecond", "summary", "analysis", "report", "PASS"])
    def generate(**kwargs):
        return SimpleNamespace(text=next(answers), usage_metadata=None)

    monkeypatch.setattr(llm, "get_client", lambda: SimpleNamespace(
        models=SimpleNamespace(generate_content=generate)))
    monkeypatch.setattr(researcher, "web_search", lambda q: [
        dict(title="Example", url="https://example.org/#test", snippet="Example")
    ])
    query = "What are the benefits and limitations of cloud computing?"
    job = client.post("/query", json={"query": query}).json()
    path = f"/runs/{job['run_id']}"
    assert client.get(path).json()["report"] == "report"
    assert len(client.get(path + "/sources").json()["sources"]) == 1
    assert len(client.get(path + "/executions").json()["executions"]) == 5
    assert client.get(f"/evaluate/{job['run_id']}").status_code == 200


def test_history_beyond_twenty():
    for i in range(22):
        create_research_run(str(i), "private report", "", 10)
    runs = client.get("/runs?summary=true").json()["runs"]
    assert len(runs) == 22
    assert "report" not in runs[0]


def test_no_evidence(monkeypatch):
    monkeypatch.setattr("backend.app.graph.workflow.create_plan", lambda query: [query])
    monkeypatch.setattr(researcher, "web_search", lambda q: [])
    job = client.post("/query", json={"query": "Unanswered question"}).json()
    assert client.get(f"/runs/{job['run_id']}").json()["status"] == "failed"
