"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";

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
        <p className="text-sm text-gray-300 mb-5">{movie.reason}</p>
        <dl className="grid grid-cols-2 gap-3 text-sm mb-6">
          <div><dt className="text-gray-400">Executed retrieval</dt><dd>{trace?.route || "Offline catalog"}</dd></div>
          <div><dt className="text-gray-400">Query understanding</dt><dd>{diagnostics ? `MiniLM v${diagnostics.model_version}` : "Unavailable"}, LLM {diagnostics?.llm_fallback?.status || "not called"}</dd></div>
        </dl>
        {trace?.stages?.length ? <>
          <h3 className="font-semibold mb-3">Candidate journey</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left tabular-nums">
              <thead className="text-gray-400"><tr><th className="py-2 pr-3">Stage</th><th className="pr-3">In</th><th className="pr-3">Out</th><th>Explanation</th></tr></thead>
              <tbody>{trace.stages.map((stage, i) => <tr key={i} className="border-t border-white/10 align-top">
                <th scope="row" className="py-3 pr-3 font-normal">{stage.name}</th>
                <td className="py-3 pr-3">{stage.input ?? "Unknown"}</td><td className="py-3 pr-3">{stage.output}</td>
                <td className="py-3 text-gray-300">{Object.entries(stage.reasons || {}).map(([why, count]) => `${why.replaceAll("_", " ")}: ${count}`).join(", ") || "No additional removals recorded"}</td>
              </tr>)}</tbody>
            </table>
          </div>
          <p className="text-xs text-gray-400 mt-3">Counts cover candidates returned to this API. AstraDB does not report how many records its index scanned or rejected internally. Pool counts can overlap before merging.</p>
        </> : <p className="text-sm text-gray-400">Stage counts are unavailable for this search. Search again against the updated API.</p>}
        <h3 className="font-semibold mt-6 mb-3">This movie’s score</h3>
        <dl className="grid grid-cols-2 gap-2 text-sm tabular-nums">
          {Object.entries(movie.breakdown || { score: movie.score }).map(([key, value]) => <div key={key} className="flex justify-between gap-3 border-b border-white/10 py-2"><dt className="text-gray-300">{key.replaceAll("_", " ")}</dt><dd>{typeof value === "number" ? value.toFixed(4) : String(value)}</dd></div>)}
        </dl>
        <details className="mt-6 text-sm"><summary className="cursor-pointer text-gray-300">Applied constraints and database filter</summary><pre className="mt-3 whitespace-pre-wrap break-words text-xs text-gray-300">{JSON.stringify({ constraints: filters, database_filter: trace?.database_filters }, null, 2)}</pre></details>
        <a href={`https://www.themoviedb.org/movie/${movie.id}`} target="_blank" rel="noopener noreferrer" className="inline-block mt-6 underline underline-offset-4 text-[var(--primary)]">Open movie on TMDB</a>
      </>}
    </dialog>
  );
}
