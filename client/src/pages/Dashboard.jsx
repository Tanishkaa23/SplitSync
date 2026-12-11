import React from "react";
import {Users, ArrowUpRight, ArrowDownLeft, ChevronRight} from "lucide-react";
import {money} from "../api";
import {useLoad} from "../hooks/useLoad";
import {State, Empty} from "../components/common/State";
import {Stat} from "../components/dashboard/Stat";
import {Charts} from "../components/dashboard/Charts";
import {ExpenseTable} from "../components/expenses/ExpenseTable";

export function Dashboard({ rev, go }) {
  const s = useLoad("/dashboard", rev);
  return (
    <State s={s}>
      {(d) => (
        <>
          <div className="dashboard-grid">
            <div className="stats">
              <Stat
                accent
                label="Your total spending"
                value={money(d.summary.totalSpending)}
              />
              <Stat
                label="You are owed"
                value={money(d.summary.youAreOwed)}
                icon={ArrowDownLeft}
              />
              <Stat
                label="You owe"
                value={money(d.summary.youOwe)}
                icon={ArrowUpRight}
              />
              <Stat
                label="Active groups"
                value={d.summary.totalGroups}
                icon={Users}
              />
            </div>
            <Charts
              monthly={d.monthlySpending}
              category={d.categoryBreakdown}
            />
          </div>
          <div className="two">
            <article className="panel">
              <h2>Your groups</h2>
              {d.groupSummaries?.length ? (
                d.groupSummaries.map((g) => (
                  <button
                    className="row-button"
                    key={g.groupId}
                    onClick={() => go("group", g.groupId)}
                  >
                    <span>
                      <b>{g.groupName}</b>
                      <small>
                        {g.memberCount} members · {g.expenseCount} expenses
                      </small>
                    </span>
                    <span
                      className={g.netBalance < 0 ? "negative" : "positive"}
                    >
                      {money(g.netBalance)} <ChevronRight size={15} />
                    </span>
                  </button>
                ))
              ) : (
                <Empty>Create a group to start splitting.</Empty>
              )}
            </article>
            <article className="panel">
              <h2>Recent expenses</h2>
              <ExpenseTable rows={d.recentExpenses} />
            </article>
          </div>
        </>
      )}
    </State>
  );
}
