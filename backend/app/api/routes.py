import logging
import time

from backend.app.database.source_repository import create_research_sources
from backend.app.evaluation.batch_evaluator import evaluate_runs

from fastapi import APIRouter, BackgroundTasks

from backend.app.database.database import initialize_database
from backend.app.database.research_repository import (
    create_research_run,
    update_research_run,
)
from backend.app.graph.workflow import research_graph
from backend.app.schemas import JobResponse, QueryRequest


router = APIRouter()

initialize_database()


def run_research_job(run_id: int, query: str) -> None:
    start_time = time.perf_counter()

    # Mark the job as running before starting the workflow.
    update_research_run(
        run_id=run_id,
        report="",
        critique="",
        latency_ms=0,
        status="running",
    )

    try:
        initial_state = {
            "run_id": run_id,
            "query": query,
            "revision_count": 0,
        }

        final_state = research_graph.invoke(initial_state)
        if not final_state["report"].strip():
            raise RuntimeError("The writer returned an empty report.")
        if final_state.get("sources"):
            create_research_sources(run_id, final_state["sources"])

        latency_ms = (time.perf_counter() - start_time) * 1000

        update_research_run(
            run_id=run_id,
            report=final_state["report"],
            critique=final_state.get("critique", ""),
            latency_ms=round(latency_ms, 2),
            status="completed",
        )

    except Exception as exc:
        logging.exception("Research run %s failed", run_id)
        latency_ms = (time.perf_counter() - start_time) * 1000

        update_research_run(
            run_id=run_id,
            report="",
            critique=str(exc) if isinstance(exc, RuntimeError) else "Research failed. Check the server logs.",
            latency_ms=round(latency_ms, 2),
            status="failed",
        )
    else:
        # Evaluation is optional and must never erase a completed report.
        try:
            evaluate_runs([run_id])
        except Exception:
            logging.exception("Evaluation failed for run %s", run_id)


@router.post("/query", response_model=JobResponse)
def query(
    request: QueryRequest,
    background_tasks: BackgroundTasks,
):
    run_id = create_research_run(
        query=request.query,
        report="",
        critique="",
        latency_ms=0,
        status="queued",
    )

    background_tasks.add_task(
        run_research_job,
        run_id,
        request.query,
    )

    return JobResponse(
        run_id=run_id,
        status="queued",
    )
