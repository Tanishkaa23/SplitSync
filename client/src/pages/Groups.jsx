import React from "react";
import {Users, ChevronRight} from "lucide-react";
import {cap} from "../constants";
import {useLoad} from "../hooks/useLoad";
import {State, Empty} from "../components/common/State";

export function Groups({ rev, go }) {
  const s = useLoad("/groups", rev);
  return (
    <State s={s}>
      {(rows) =>
        rows.length ? (
          <div className="group-grid">
            {rows.map((g) => (
              <button
                className="group-card"
                key={g._id}
                onClick={() => go("group", g._id)}
              >
                <div className="stat-icon">
                  <Users />
                </div>
                <span className="badge">{cap(g.category)}</span>
                <h2>{g.name}</h2>
                <p>{g.description || "Shared expenses"}</p>
                <footer>
                  {g.members.length} members <ChevronRight />
                </footer>
              </button>
            ))}
          </div>
        ) : (
          <Empty>No groups yet. Create your first group.</Empty>
        )
      }
    </State>
  );
}
