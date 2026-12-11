import React, {useState} from "react";

export function Form({ onSubmit, children, label = "Save" }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          await onSubmit(new FormData(e.currentTarget));
        } catch (e) {
          setError(e.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button className="primary wide" disabled={busy}>
        {busy ? "Saving…" : label}
      </button>
    </form>
  );
}

export function Field({ label, ...props }) {
  return (
    <label>
      {label}
      <input {...props} />
    </label>
  );
}

export function Select({ label, children, ...props }) {
  return (
    <label>
      {label}
      <select {...props}>{children}</select>
    </label>
  );
}
