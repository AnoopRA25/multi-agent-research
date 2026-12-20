import { useState } from "react";
import type { ResearchRunSummary } from "../services/api";
import { Icon } from "./Artwork";
type Props = {
  runs: ResearchRunSummary[];
  full: boolean;
  open: () => void;
  onSelect: (id: number) => void;
  connection: string;
};
export default function HistoryPanel({
  runs,
  full,
  open,
  onSelect,
  connection,
}: Props) {
  const [term, setTerm] = useState("");
  const [status, setStatus] = useState("all");
  const rows = full
    ? runs.filter(
        (r) =>
          (status === "all" || r.status === status) &&
          `#${r.id} ${r.query}`
            .toLowerCase()
            .includes(term.trim().toLowerCase()),
      )
    : runs.slice(0, 4);
  return (
    <section className="history">
      <header>
        <h2>
          <Icon name="history" />
          {full ? "Research history" : "Recent research"}
        </h2>
        {!full && (
          <button onClick={open}>
            View history <Icon name="arrow" />
          </button>
        )}
      </header>
      {full && (
        <div className="filter">
          <Icon name="search" />
          <input
            type="search"
            placeholder={`Search ${runs.length} loaded runs`}
            aria-label="Search loaded runs"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {["all", "completed", "queued", "running", "failed"].map((s) => (
              <option key={s} value={s}>
                {s === "all" ? "All statuses" : s}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="list">
        {rows.map((r) => (
          <button className="row" key={r.id} onClick={() => onSelect(r.id)}>
            <span className="doc">
              <Icon name="file" />
            </span>
            <span className="question">
              {r.query}
              <small>
                Run #{r.id}
                {r.created_at && "   ·   " + r.created_at.slice(0, 10)}
              </small>
            </span>
            <span className={"pill " + r.status}>{r.status}</span>
            <Icon name="arrow" />
          </button>
        ))}
        {!rows.length && (
          <p className="empty">
            {connection === "Offline"
              ? "Cannot load history. Check the API connection."
              : connection === "Connecting"
                ? "Loading research…"
                : runs.length
                  ? "No matching runs in the loaded history."
                  : "Your research will appear here."}
          </p>
        )}
      </div>
    </section>
  );
}
