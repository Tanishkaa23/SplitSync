import React from "react";

export function Pager({ p, page, setPage }) {
  return (
    p && (
      <div className="pager">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
          Previous
        </button>
        <span>
          Page {page} of {Math.max(1, p.totalPages)}
        </span>
        <button
          disabled={page >= p.totalPages}
          onClick={() => setPage(page + 1)}
        >
          Next
        </button>
      </div>
    )
  );
}
