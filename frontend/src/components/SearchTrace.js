"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";

const REMOVAL_REASONS = {
  before_min_year: "released before your earliest year",
  after_max_year: "released after your latest year",
  language_mismatch: "wrong language",
  below_min_rating: "below your minimum rating",
  excluded_genre: "contains a genre you excluded",
  required_genre_missing: "did not match the requested genre",
  excluded_content: "matched an excluded term in metadata",
  director_mismatch: "wrong director",
  actor_mismatch: "did not include the requested actor",
  duplicate_id: "duplicate movie",
  duplicate_title: "duplicate title",
  watched_or_excluded: "already watched or excluded",
  outside_watchlist: "not in your watchlist",
  missing_vector: "missing a movie embedding",
  illness_not_supported_by_metadata: "did not mention the requested illness",
  below_relevance_threshold: "below the relevance cutoff",
  anchor_scored_separately: "reference movie handled separately",
  duplicate_or_franchise_cap: "duplicate or too many films from one franchise",
  outside_top_k: "ranked below the number of results requested",
};

function stageExplanation(stage) {
  if (stage.input == null) return `${stage.output} movies retrieved by meaning`;
  if (stage.name === "Merge retrieval pools") return `${stage.input} retrieved entries combined into ${stage.output} unique movies`;
  const changes = Object.entries(stage.reasons || {}).filter(([, count]) => count > 0)
    .map(([reason, count]) => `${count} ${REMOVAL_REASONS[reason] || reason.replaceAll("_", " ")}`);
  return `${stage.output} of ${stage.input} movies kept${changes.length ? `. ${changes.join("; ")}.` : ". None removed."}`;
}

const STAGES = {
  "Dense ANN candidates returned": "Find similar movies",
  "Merge retrieval pools": "Combine search sources",
  "Candidate filters": "Apply your requirements",
  "Personal history and watchlist": "Apply your library preferences",
  "Relevance and scoring guards": "Score the remaining movies",
  "Deduplicate, franchise cap and top-k": "Choose the final results",
  "Top-k selection": "Choose the final results",
};

export default function SearchTrace({ movie, trace, diagnostics, filters, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    if (movie) dialog.current?.showModal();
    else dialog.current?.close();
  }, [movie]);

  return (
    <dialog ref={dialog} onCancel={onClose} aria-labelledby="trace-title"
      className="m-auto w-[calc(100%_-_2rem)] max-w-3xl max-h-[85vh] overflow-auto bg-[#101010] text-white border border-white/20 p-5 md:p-8 backdrop:bg-black/80">
      {movie && <>
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 id="trace-title" className="text-2xl font-bold">Why this result?</h2>
            <p className="text-gray-300 mt-1">{movie.title} ({movie.year})</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close search trace" className="p-2 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[var(--primary)]"><X /></button>
        </div>
        <p className="text-sm text-gray-200 mb-3">{filters?.genres?.length ? `This movie matches the requested genre: ${filters.genres.join(", ")}.` : movie.reason}</p>
        <p className="text-sm text-gray-300 mb-6">{trace?.mode === "dense_only"
          ? "Dense-only compares the query with movie embeddings. It does not use MiniLM’s extracted requirements."
          : trace?.mode === "static_hybrid"
            ? "Static hybrid uses fixed retrieval rules. MiniLM’s extracted requirements are not applied in this mode."
          : diagnostics?.llm_fallback?.status === "succeeded"
            ? "MiniLM identified the request. The LLM fallback resolved details the small model could not extract, and those details were used in search."
            : "The app used the query-understanding model and its extracted requirements to guide search."}</p>
        {trace?.stages?.length ? <>
          <h3 className="font-semibold mb-3">How the search narrowed down</h3>
          <ol className="divide-y divide-white/10">
            {trace.stages.map((stage, i) => <li key={i} className="py-3 grid sm:grid-cols-[190px_1fr] gap-1 sm:gap-5 text-sm">
              <span className="font-semibold">{STAGES[stage.name] || stage.name}</span>
              <span className="text-gray-300 tabular-nums">{stageExplanation(stage)}</span>
            </li>)}
          </ol>
          <p className="text-xs text-gray-400 mt-3">These are real counts of movies returned to the app, not the total database size. The database applies the requested filters before returning candidates.</p>
        </> : <p className="text-sm text-gray-400">Stage counts are unavailable for this search. Search again against the updated API.</p>}
        <details className="mt-6 text-sm"><summary className="cursor-pointer text-gray-300">Technical score breakdown</summary>
        <p className="text-xs text-gray-400 mt-3">Ranking signals are not probabilities that a movie is correct. The final score combines relevance with bonuses and penalties.</p>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm tabular-nums mt-3">
          {Object.entries(movie.breakdown || { score: movie.score }).map(([key, value]) => <div key={key} className="flex justify-between gap-3 border-b border-white/10 py-2"><dt className="text-gray-300">{key.replaceAll("_", " ")}</dt><dd>{typeof value === "number" ? value.toFixed(4) : String(value)}</dd></div>)}
        </dl></details>
        <details className="mt-6 text-sm"><summary className="cursor-pointer text-gray-300">Applied constraints and database filter</summary><pre className="mt-3 whitespace-pre-wrap break-words text-xs text-gray-300">{JSON.stringify({ constraints: filters, database_filter: trace?.database_filters }, null, 2)}</pre></details>
        <a href={`https://www.themoviedb.org/movie/${movie.id}`} target="_blank" rel="noopener noreferrer" className="inline-block mt-6 underline underline-offset-4 text-[var(--primary)]">Open movie on TMDB</a>
      </>}
    </dialog>
  );
}
