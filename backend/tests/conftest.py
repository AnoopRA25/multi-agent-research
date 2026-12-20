import os
import tempfile
from pathlib import Path

import pytest

from backend.app.database import database

# Module imports initialize SQLite before pytest fixtures run.
_temp = tempfile.TemporaryDirectory()
database.DATABASE_PATH = Path(_temp.name) / "collection.db"
os.environ["GEMINI_API_KEY"] = "offline-test"
os.environ["LLM_MODEL"] = "gemini-2.5-flash"


@pytest.fixture(autouse=True)
def isolated_database(tmp_path, monkeypatch):
    monkeypatch.setattr(database, "DATABASE_PATH", tmp_path / "test.db")
    database.initialize_database()


@pytest.fixture
def saved_run():
    from backend.app.database.research_repository import create_research_run
    from backend.app.database.execution_repository import create_agent_execution

    run_id = create_research_run("Test research query", "Test report", "PASS", 10, "completed")
    create_agent_execution(run_id, "planner", "completed", 10)
    return run_id
