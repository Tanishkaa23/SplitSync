import React, {useState} from "react";
import {Plus, Trash2} from "lucide-react";
import {api, id, money, paise} from "../api";
import {cap} from "../constants";
import {useLoad} from "../hooks/useLoad";
import {State, Empty} from "../components/common/State";
import {Modal} from "../components/common/Modal";
import {Form, Field} from "../components/common/Form";
import {Stat} from "../components/dashboard/Stat";
import {GroupForm} from "../components/groups/GroupForm";
import {ExpenseForm} from "../components/expenses/ExpenseForm";
import {Expenses} from "./Expenses";
import {Settlements} from "./Settlements";

export function GroupPage({ groupId, user, rev, refresh, notify, go }) {
  const s = useLoad("/groups/" + groupId, rev);
  const summary = useLoad("/groups/" + groupId + "/summary", rev);
  const [modal, setModal] = useState(null),
    [tab, setTab] = useState("Expenses");
  const open = (type, item) => setModal({ type, item });
  const close = () => setModal(null);
  const mutate = async (path, method, body) => {
    await api(path, method, body);
    close();
    refresh();
    notify("Changes saved successfully");
  };
  const base = "/groups/" + groupId;
  return (
    <State s={s} retry={refresh}>
      {(g) => {
        const admin = g.members.some(
          (m) => id(m.user) === id(user) && m.role === "admin",
        );
        const name = (k) =>
          g.members.find((m) => id(m.user) === id(k))?.user.name ||
          "Former member";
        const m = modal;
        return (
          <>
            <div className="group-heading">
              <div>
                <button className="text" onClick={() => go("groups")}>
                  ← All groups
                </button>
                <h1>{g.name}</h1>
                <p>
                  {g.description || cap(g.category)} · {g.members.length}{" "}
                  members
                </p>
              </div>
              <div className="actions">
                {admin && (
                  <>
                    <button onClick={() => open("group", g)}>Edit group</button>
                    <button
                      className="danger"
                      onClick={() => open("deleteGroup")}
                    >
                      Delete group
                    </button>
                  </>
                )}
                <button className="primary" onClick={() => open("expense")}>
                  <Plus size={17} /> Add expense
                </button>
              </div>
            </div>
            <State s={summary}>
              {(d) => (
                <>
                  <div className="group-stats">
                    <Stat
                      accent
                      label="Group spending"
                      value={money(d.totalExpenses)}
                    />
                    <Stat
                      label="Outstanding"
                      value={money(d.outstandingAmount)}
                    />
                    <Stat
                      label="Payments recorded"
                      value={money(d.totalSettled)}
                    />
                  </div>
                  <div
                    className="tabs"
                    role="group"
                    aria-label="Group sections"
                  >
                    {["Expenses", "Balances", "Members", "Payments"].map(
                      (t) => (
                        <button
                          key={t}
                          className={tab === t ? "selected" : ""}
                          onClick={() => setTab(t)}
                        >
                          {t}
                        </button>
                      ),
                    )}
                  </div>
                  {tab === "Expenses" && (
                    <Expenses group={g} user={user} rev={rev} open={open} />
                  )}{" "}
                  {tab === "Balances" && (
                    <div className="two">
                      <article className="panel">
                        <h2>Member balances</h2>
                        {d.balances.map((b) => (
                          <div className="legend" key={b.user}>
                            <span>{name(b.user)}</span>
                            <b
                              className={
                                b.netBalance < 0 ? "negative" : "positive"
                              }
                            >
                              {b.netBalance < 0
                                ? "Owes "
                                : b.netBalance > 0
                                  ? "Receives "
                                  : ""}
                              {money(Math.abs(b.netBalance))}
                            </b>
                          </div>
                        ))}
                      </article>
                      <article className="panel">
                        <h2>Suggested payments</h2>
                        <p className="muted">
                          Record a payment after transferring money outside
                          SplitSync.
                        </p>
                        {d.suggestedSettlements.length ? (
                          d.suggestedSettlements.map((x, i) => (
                            <div className="payment-row" key={i}>
                              <span>
                                {name(x.from)} → {name(x.to)}
                                <b>{money(x.amount)}</b>
                              </span>
                              {x.from === id(user) && (
                                <button
                                  className="primary"
                                  onClick={() => open("settle", x)}
                                >
                                  Settle up
                                </button>
                              )}
                            </div>
                          ))
                        ) : (
                          <Empty>Everyone is settled up!</Empty>
                        )}
                      </article>
                    </div>
                  )}
                  {tab === "Members" && (
                    <article className="panel">
                      <div className="section-head">
                        <h2>Members</h2>
                        {admin && (
                          <button
                            className="primary"
                            onClick={() => open("member")}
                          >
                            <Plus size={16} /> Add member
                          </button>
                        )}
                      </div>
                      {g.members.map((x) => (
                        <div className="member-row" key={id(x.user)}>
                          <div className="avatar">{x.user.name[0]}</div>
                          <div>
                            <b>{x.user.name}</b>
                            <small>{x.user.email}</small>
                          </div>
                          <span className="badge">{x.role}</span>
                          {admin && id(x.user) !== id(g.createdBy) && (
                            <button
                              className="icon danger"
                              aria-label="Remove member"
                              onClick={() => open("removeMember", x)}
                            >
                              <Trash2 size={17} />
                            </button>
                          )}
                        </div>
                      ))}
                    </article>
                  )}
                  {tab === "Payments" && (
                    <Settlements group={g} user={user} rev={rev} open={open} />
                  )}
                </>
              )}
            </State>
            {m && (
              <Modal
                title={
                  {
                    expense: m.item ? "Edit expense" : "Add expense",
                    group: "Edit group",
                    member: "Add member",
                    settle: "Record payment",
                    detail: "Expense details",
                    deleteExpense: "Delete expense",
                    deleteSettlement: "Delete payment",
                    removeMember: "Remove member",
                    deleteGroup: "Delete group",
                  }[m.type]
                }
                close={close}
              >
                {m.type === "expense" && (
                  <ExpenseForm
                    group={g}
                    user={user}
                    expense={m.item}
                    save={(body) =>
                      mutate(
                        base + "/expenses" + (m.item ? "/" + m.item._id : ""),
                        m.item ? "PATCH" : "POST",
                        body,
                      )
                    }
                  />
                )}{" "}
                {m.type === "group" && (
                  <GroupForm
                    group={g}
                    save={(body) => mutate(base, "PATCH", body)}
                  />
                )}{" "}
                {m.type === "member" && (
                  <Form
                    onSubmit={(f) =>
                      mutate(base + "/members", "POST", Object.fromEntries(f))
                    }
                  >
                    <p>Enter the email of a registered SplitSync user.</p>
                    <Field label="Email" name="email" type="email" required />
                  </Form>
                )}
                {m.type === "settle" && (
                  <Form
                    label="Record payment"
                    onSubmit={(f) =>
                      mutate(base + "/settlements", "POST", {
                        paidTo: m.item.to,
                        amount: paise(f.get("amount")),
                        note: f.get("note"),
                      })
                    }
                  >
                    <p>
                      Paying {name(m.item.to)}. Record only money already
                      transferred.
                    </p>
                    <Field
                      label="Amount (₹)"
                      name="amount"
                      type="number"
                      min="0.01"
                      max={m.item.amount / 100}
                      step="0.01"
                      defaultValue={m.item.amount / 100}
                      required
                    />
                    <Field label="Note" name="note" maxLength={500} />
                  </Form>
                )}
                {m.type === "detail" && (
                  <>
                    <h3>
                      {m.item.title} · {money(m.item.amount)}
                    </h3>
                    <p>{m.item.description}</p>
                    <p>
                      Paid by {name(m.item.paidBy)} · {cap(m.item.splitType)}{" "}
                      split
                    </p>
                    {m.item.splits.map((x) => (
                      <div className="legend" key={id(x.user)}>
                        <span>{name(x.user)}</span>
                        <b>{money(x.amount)}</b>
                      </div>
                    ))}
                  </>
                )}
                {[
                  "deleteExpense",
                  "deleteSettlement",
                  "removeMember",
                  "deleteGroup",
                ].includes(m.type) && (
                  <Form
                    label="Confirm removal"
                    onSubmit={async () => {
                      const path =
                        m.type === "deleteExpense"
                          ? base + "/expenses/" + m.item._id
                          : m.type === "deleteSettlement"
                            ? base + "/settlements/" + m.item._id
                            : m.type === "removeMember"
                              ? base + "/members/" + id(m.item.user)
                              : base;
                      await mutate(path, "DELETE");
                      if (m.type === "deleteGroup") go("groups");
                    }}
                  >
                    <p>
                      This action cannot be undone. Financial balances will be
                      recalculated where applicable.
                    </p>
                  </Form>
                )}
              </Modal>
            )}
          </>
        );
      }}
    </State>
  );
}
