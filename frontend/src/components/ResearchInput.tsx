import { useRef, useState } from "react";
import { Icon } from "./Artwork";
const examples = [
  ["Generative AI", "What are the major applications of generative AI?"],
  [
    "Cloud computing",
    "What are the benefits and limitations of cloud computing?",
  ],
  [
    "5G vs 4G",
    "How is 5G different from 4G in terms of capabilities and applications?",
  ],
];
export default function ResearchInput({
  onSubmit,
  loading,
}: {
  onSubmit: (query: string) => void;
  loading: boolean;
}) {
  const [query, setQuery] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (query.trim() && !loading) onSubmit(query.trim());
        }}
      >
        <textarea
          ref={field}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Research question"
          placeholder="Ask a research question…"
          rows={3}
          disabled={loading}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey))
              e.currentTarget.form?.requestSubmit();
          }}
        />
        <div className="tools">
          <span>
            <Icon name="spark" />
            Multi-agent research
          </span>
          <button
            className="primary"
            disabled={loading}
            aria-disabled={!query.trim()}
            onClick={() => {
              if (!query.trim()) field.current?.focus();
            }}
          >
            {loading ? "Starting…" : "Start research"}
            <Icon name="arrow" />
          </button>
        </div>
      </form>
      <div className="examples">
        Try asking about{" "}
        {examples.map(([label, q]) => (
          <button
            key={label}
            disabled={loading}
            onClick={() => {
              setQuery(q);
              field.current?.focus();
            }}
          >
            {label}
            <Icon name="up" />
          </button>
        ))}
      </div>
    </>
  );
}
