import React, {useState} from "react";
import {Trash2} from "lucide-react";
import {id, money, date} from "../api";
import {useLoad} from "../hooks/useLoad";
import {State, Empty} from "../components/common/State";
import {Pager} from "../components/common/Pager";

export function Settlements({ group, user, rev, open }) {
  const [page, setPage] = useState(1);
  const s = useLoad(
    (group ? `/groups/${group._id}/settlements` : "/settlements/me") +
      `?page=${page}&limit=10`,
    rev,
  );
  const admin = group?.members.some(
    (m) => id(m.user) === id(user) && m.role === "admin",
  );
  return (
    <article className="panel">
      <h2>Payment history</h2>
      <State s={s}>
        {(rows, p) => (
          <>
            {rows.length ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Payment</th>
                      <th>Date</th>
                      <th>Amount</th>
                      {group && <th>Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((x) => (
                      <tr key={x._id}>
                        <td>
                          <b>
                            {x.paidBy?.name} → {x.paidTo?.name}
                          </b>
                          <small>{x.note || x.group?.name}</small>
                        </td>
                        <td>{date(x.paymentDate)}</td>
                        <td>{money(x.amount)}</td>
                        {group && (
                          <td>
                            {(admin ||
                              id(x.createdBy) === id(user) ||
                              id(x.paidBy) === id(user)) && (
                              <button
                                className="icon danger"
                                aria-label="Delete payment"
                                onClick={() => open("deleteSettlement", x)}
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>No payments recorded.</Empty>
            )}
            <Pager p={p} page={page} setPage={setPage} />
          </>
        )}
      </State>
    </article>
  );
}
