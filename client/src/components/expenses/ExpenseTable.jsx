import React from "react";
import {money, date} from "../../api";
import {cap} from "../../constants";
import {Empty} from "../common/State";

export function ExpenseTable({ rows = [], actions }) {
  return rows.length ? (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Expense</th>
            <th>Paid by</th>
            <th>Date</th>
            <th>Amount</th>
            {actions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => (
            <tr key={x._id}>
              <td>
                <b>{x.title}</b>
                <small>
                  {cap(x.category)} {x.group?.name && ` · ${x.group.name}`}
                </small>
              </td>
              <td>{x.paidBy?.name || "Member"}</td>
              <td>{date(x.expenseDate)}</td>
              <td>
                <b>{money(x.amount)}</b>
              </td>
              {actions && <td>{actions(x)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty>No expenses found.</Empty>
  );
}
