import React from "react";
import {money} from "../api";
import {useLoad} from "../hooks/useLoad";
import {State} from "../components/common/State";
import {Stat} from "../components/dashboard/Stat";

export function PersonalBalances({ rev, go }) {
  const s = useLoad("/balances/me", rev);
  return (
    <State s={s}>
      {(d) => (
        <>
          <div className="group-stats">
            <Stat accent label="Net balance" value={money(d.netBalance)} />
            <Stat label="You owe" value={money(d.youOwe)} />
            <Stat label="You are owed" value={money(d.youAreOwed)} />
          </div>
          <article className="panel">
            <h2>Balances by group</h2>
            {d.groups.map((g) => (
              <button
                className="row-button"
                key={g.groupId}
                onClick={() => go("group", g.groupId)}
              >
                {g.groupName}
                <b>{money(g.netBalance)}</b>
              </button>
            ))}
          </article>
        </>
      )}
    </State>
  );
}
