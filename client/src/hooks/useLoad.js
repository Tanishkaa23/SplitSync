import {useState, useEffect} from "react";
import {api} from "../api";

export function useLoad(path, rev = 0) {
  const [state, set] = useState({ loading: true });
  useEffect(() => {
    let active = true;
    set({ loading: true });
    if (!path) {
      set({ loading: false });
      return;
    }
    api(path)
      .then(
        (r) =>
          active &&
          set({ data: r.data, pagination: r.pagination, loading: false }),
      )
      .catch((error) => active && set({ error, loading: false }));
    return () => {
      active = false;
    };
  }, [path, rev]);
  return state;
}
