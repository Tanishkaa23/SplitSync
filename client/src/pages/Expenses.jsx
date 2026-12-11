import React, {useState, useEffect} from "react";
import {Plus, Trash2, Pencil} from "lucide-react";
import {id} from "../api";
import {categories, cap} from "../constants";
import {useLoad} from "../hooks/useLoad";
import {State} from "../components/common/State";
import {Field, Select} from "../components/common/Form";
import {ExpenseTable} from "../components/expenses/ExpenseTable";
import {Pager} from "../components/common/Pager";

export function Expenses({ group, user, rev, mutate, open }) {
  const [search, setSearch] = useState(""),
    [category, setCategory] = useState(""),
    [sort, setSort] = useState("latest"),
    [payer, setPayer] = useState(""),
    [from, setFrom] = useState(""),
    [to, setTo] = useState(""),
    [page, setPage] = useState(1);
  const [debounced, setDebounced] = useState(search);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 350);
    return () => clearTimeout(t);
  }, [search]);
  const q = new URLSearchParams({ page, limit: 10 });
  if (group) {
    if (debounced) q.set("search", debounced);
    if (category) q.set("category", category);
    if (payer) q.set("paidBy", payer);
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    q.set("sort", sort);
  }
  const path = group ? `/groups/${group._id}/expenses` : "/expenses";
  const s = useLoad(path + "?" + q, rev);
  const admin = group?.members.some(
    (m) => id(m.user) === id(user) && m.role === "admin",
  );
  const change = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };
  return (
    <article className="panel">
      <div className="section-head">
        <h2>Expenses</h2>
        {group && (
          <button className="primary" onClick={() => open("expense")}>
            <Plus size={17} /> Add expense
          </button>
        )}
      </div>
      {group && (
        <div className="filters">
          <Field
            label="Search"
            value={search}
            onChange={change(setSearch)}
            placeholder="Expense title"
          />
          <Select
            label="Category"
            value={category}
            onChange={change(setCategory)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {cap(c)}
              </option>
            ))}
          </Select>
          <Select label="Payer" value={payer} onChange={change(setPayer)}>
            <option value="">Everyone</option>
            {group.members.map((m) => (
              <option key={id(m.user)} value={id(m.user)}>
                {m.user.name}
              </option>
            ))}
          </Select>
          <Select label="Sort" value={sort} onChange={change(setSort)}>
            {["latest", "oldest", "highest", "lowest"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </Select>
          <Field
            label="From"
            type="date"
            value={from}
            onChange={change(setFrom)}
          />
          <Field label="To" type="date" value={to} onChange={change(setTo)} />
        </div>
      )}
      <State s={s}>
        {(rows, p) => (
          <>
            <ExpenseTable
              rows={rows}
              actions={
                group
                  ? (x) => (
                      <div className="actions">
                        <button onClick={() => open("detail", x)}>View</button>
                        {(admin || id(x.createdBy) === id(user)) && (
                          <>
                            <button
                              className="icon"
                              aria-label="Edit expense"
                              onClick={() => open("expense", x)}
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              className="icon danger"
                              aria-label="Delete expense"
                              onClick={() => open("deleteExpense", x)}
                            >
                              <Trash2 size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    )
                  : undefined
              }
            />
            <Pager p={p} page={page} setPage={setPage} />
          </>
        )}
      </State>
    </article>
  );
}
