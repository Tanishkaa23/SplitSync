import React from "react";

export function State({ s, children, retry }) {
  if (s.loading)
    return (
      <div className="state" role="status">
        Loading…
      </div>
    );
  if (s.error)
    return (
      <div className="state error" role="alert">
        {s.error.message} {retry && <button onClick={retry}>Retry</button>}
      </div>
    );
  return children(s.data, s.pagination);
}

export function Empty({ children = "Nothing here yet." }) {
  return <div className="state">{children}</div>;
}
