import { useEffect, useState, useRef } from "react";
import { Icon, Logo } from "./Artwork";
import ResearchInput from "./ResearchInput";
import HistoryPanel from "./HistoryPanel";
import ReportViewer from "./ReportViewer";
import AgentTimeline from "./AgentTimeline";
import EvaluationPanel from "./EvaluationPanel";
import SourceCards from "./SourceCards";
import {
  getEvaluation,
  getExecutions,
  getRun,
  getRuns,
  getSources,
  submitResearch,
  type AgentExecution,
  type Evaluation,
  type ResearchRunSummary,
  type ResearchSource,
  type RunResponse,
} from "../services/api";

export default function Dashboard() {
  const [history, setHistory] = useState(false);
  const [runs, setRuns] = useState<ResearchRunSummary[]>([]);
  const [connection, setConnection] = useState("Connecting");
  const [selected, setSelected] = useState<number | null>(null);
  const [run, setRun] = useState<RunResponse | null>(null);
  const [sources, setSources] = useState<ResearchSource[]>([]);
  const [steps, setSteps] = useState<AgentExecution[]>([]);
  const [review, setReview] = useState("");
  const [score, setScore] = useState<Evaluation | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [draft, setDraft] = useState(0);
  const request = useRef(0);

  useEffect(() => {
    let active = true;
    async function read() {
      try {
        const data = await getRuns();
        if (active) {
          setRuns(data.runs);
          setConnection("Connected");
        }
      } catch {
        if (active) setConnection("Offline");
      }
    }
    void read();
    const timer = setInterval(read, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [refresh]);

  function navigate(id: number | null, full = false) {
    request.current++;
    setSaving(false);
    setHistory(full);
    setSelected(id);
    setRun(null);
    setSteps([]);
    setScore(null);
    setReview("");
    setSources([]);
    setError("");
    window.scrollTo(0, 0);
  }

  async function submit(query: string) {
    const version = ++request.current;
    setSaving(true);
    setError("");
    try {
      const job = await submitResearch(query);
      if (version === request.current) navigate(job.run_id);
      setRefresh((n) => n + 1);
    } catch {
      if (version === request.current) {
        setSaving(false);
        setError(
          "Could not start research. Check the API connection and your question.",
        );
      }
    }
  }

  useEffect(() => {
    if (selected === null) return;
    const id = selected;
    let active = true;
    let timer: number | undefined;
    async function read() {
      try {
        const current = await getRun(id);
        if (!active) return;
        setRun(current);
        const done =
          current.status === "completed" || current.status === "failed";
        const activity = getExecutions(id)
          .then((data) => {
            if (active) setSteps(data.executions);
          })
          .catch(() => {});
        if (!done) {
          await activity;
          if (active) timer = window.setTimeout(read, 2000);
          return;
        }
        setRefresh((n) => n + 1);
        if (current.status === "completed") {
          void getSources(id)
            .then((data) => {
              if (active) setSources(data.sources);
            })
            .catch(() => {
              if (active) setError("Sources could not be loaded.");
            });
          void getEvaluation(id)
            .then((data) => {
              if (active) {
                setScore(data);
                if (!data)
                  setReview(
                    "No saved score. Evaluation requires a matching dataset question.",
                  );
              }
            })
            .catch(() => {
              if (active) setReview("Evaluation unavailable.");
            });
        }
      } catch {
        if (active)
          setError("Unable to read this run. Reopen it from history to retry.");
      }
    }
    void read();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [selected]);

  const home = selected === null && !history;
  return (
    <>
      <div className="sky" aria-hidden="true">
        <div />
      </div>
      <nav>
        <button className="brand" onClick={() => navigate(null)}>
          <Logo />
          ResearchAI
        </button>
        <div className="links">
          <button aria-pressed={home} onClick={() => navigate(null)}>
            Workspace
          </button>
          <button
            aria-pressed={history && selected === null}
            onClick={() => navigate(null, true)}
          >
            <Icon name="history" />
            History
          </button>
        </div>
        <button
          className="new"
          aria-label="New research"
          onClick={() => {
            navigate(null);
            setDraft((n) => n + 1);
            requestAnimationFrame(() =>
              document.querySelector("textarea")?.focus(),
            );
          }}
        >
          <Icon name="plus" />
          <span>New research</span>
        </button>
      </nav>
      <main>
        {home && (
          <div className="hero">
            <span className="badge">
              <i />
              Multi-agent research system
            </span>
            <h1>
              Research anything.
              <br />
              Let AI <em>investigate.</em>
            </h1>
            <p>
              Five AI agents plan, search, analyze, write, and review your
              report.
            </p>
            <ResearchInput key={draft} onSubmit={submit} loading={saving} />
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        {selected === null ? (
          <HistoryPanel
            full={history}
            open={() => navigate(null, true)}
            runs={runs}
            connection={connection}
            onSelect={(id) => navigate(id, history)}
          />
        ) : (
          <div className="result">
            <button onClick={() => navigate(null, history)}>
              <Icon name="back" />
              Back to {history ? "history" : "workspace"}
            </button>
            {run ? (
              <>
                <header>
                  <span>Run #{selected}</span>
                  <span className={"pill " + run.status}>{run.status}</span>
                </header>
                <h1>{run.query}</h1>
                {run.status === "completed" ? (
                  <>
                    <ReportViewer report={run.report} critique={run.critique} />
                    <EvaluationPanel evaluation={score} />
                    {!score && review && (
                      <section className="evaluation-panel">
                        <h2>Research quality</h2>
                        <p role="status">{review}</p>
                        <button
                          className="new"
                          disabled={review === "Evaluating…"}
                          onClick={async () => {
                            const version = request.current;
                            setReview("Evaluating…");
                            try {
                              const data = await getEvaluation(
                                run.run_id,
                                true,
                              );
                              if (version === request.current) setScore(data);
                            } catch (e) {
                              if (version === request.current)
                                setReview(
                                  e instanceof Error
                                    ? e.message
                                    : "Evaluation unavailable.",
                                );
                            }
                          }}
                        >
                          Evaluate report
                        </button>
                      </section>
                    )}
                  </>
                ) : run.status === "failed" ? (
                  <section>
                    <p role="alert">{run.critique || "Research failed."}</p>
                    <button className="primary" disabled={saving} onClick={() => submit(run.query)}>
                      {saving ? "Starting…" : "Retry as new run"}
                    </button>
                  </section>
                ) : (
                  <p role="status">Research {run.status}…</p>
                )}
                <AgentTimeline executions={steps} />
                <SourceCards sources={sources} />
              </>
            ) : (
              !error && <p role="status">Loading run #{selected}…</p>
            )}
          </div>
        )}
        <footer>
          <span className={connection}>
            <i />
            {connection}
          </span>
          <a
            href="https://github.com/AnoopRA25/multi-agent-research"
            target="_blank"
            rel="noreferrer"
          >
            GitHub <Icon name="up" />
          </a>
        </footer>
      </main>
    </>
  );
}
