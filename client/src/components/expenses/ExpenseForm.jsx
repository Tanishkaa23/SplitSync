import React, {useState} from "react";
import {id, money, paise} from "../../api";
import {categories, cap} from "../../constants";
import {Form, Field, Select} from "../common/Form";

export function ExpenseForm({ group, user, expense, save }) {
  const members = group.members;
  const [amount, setAmount] = useState(
    expense ? String(expense.amount / 100) : "",
  );
  const [type, setType] = useState(expense?.splitType || "equal");
  const [selected, setSelected] = useState(
    expense
      ? expense.splits.map((x) => id(x.user))
      : members.map((m) => id(m.user)),
  );
  const [values, setValues] = useState(
    Object.fromEntries(
      (expense?.splits || []).map((x) => [
        id(x.user),
        expense.splitType === "exact" ? x.value / 100 : x.value,
      ]),
    ),
  );
  const total = Number(amount) || 0;
  const weights = selected.reduce((s, k) => s + (Number(values[k]) || 0), 0);
  return (
    <Form
      onSubmit={(f) => {
        const body = Object.fromEntries(f);
        body.amount = paise(amount);
        body.splitType = type;
        body.splits = selected.map((k) =>
          type === "equal"
            ? { user: k }
            : {
                user: k,
                value:
                  type === "exact"
                    ? paise(String(values[k] ?? ""))
                    : Number(values[k] ?? (type === "shares" ? 1 : 0)),
              },
        );
        if (!selected.length) throw Error("Select at least one participant");
        if (!body.amount) throw Error("Amount must be positive");
        return save(body);
      }}
    >
      <Field
        label="What was it for?"
        name="title"
        defaultValue={expense?.title}
        required
        maxLength={100}
      />
      <Field
        label="Amount (₹)"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        inputMode="decimal"
        required
      />
      <Select
        label="Paid by"
        name="paidBy"
        defaultValue={id(expense?.paidBy || user)}
      >
        {members.map((m) => (
          <option key={id(m.user)} value={id(m.user)}>
            {m.user.name}
          </option>
        ))}
      </Select>
      <div className="form-grid">
        <Select
          label="Category"
          name="category"
          defaultValue={expense?.category || "food"}
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {cap(c)}
            </option>
          ))}
        </Select>
        <Field
          label="Date"
          name="expenseDate"
          type="date"
          defaultValue={(
            expense?.expenseDate || new Date().toISOString()
          ).slice(0, 10)}
          required
        />
      </div>
      <Field
        label="Note (optional)"
        name="description"
        defaultValue={expense?.description}
        maxLength={500}
      />
      <Select
        label="How to split"
        value={type}
        onChange={(e) => {
          setType(e.target.value);
          setValues({});
        }}
      >
        {[
          ["equal", "Equally"],
          ["exact", "Exact amounts"],
          ["percentage", "Percentages"],
          ["shares", "By shares"],
        ].map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </Select>
      <fieldset>
        <legend>Split between</legend>
        {members.map((m) => {
          const k = id(m.user),
            checked = selected.includes(k),
            v = Number(values[k] ?? (type === "shares" ? 1 : 0));
          const preview =
            type === "equal"
              ? total / selected.length
              : type === "exact"
                ? v
                : type === "percentage"
                  ? (total * v) / 100
                  : (total * v) /
                    (selected.reduce((s, k) => s + Number(values[k] ?? 1), 0) ||
                      1);
          return (
            <div className="split-row" key={k}>
              <label>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setSelected(
                      checked
                        ? selected.filter((x) => x !== k)
                        : [...selected, k],
                    )
                  }
                />
                {m.user.name}
              </label>
              {checked && type !== "equal" && (
                <input
                  aria-label={`${m.user.name} ${type}`}
                  type="number"
                  min={type === "shares" ? 1 : 0}
                  step={type === "shares" ? 1 : 0.01}
                  required
                  value={values[k] ?? (type === "shares" ? 1 : "")}
                  onChange={(e) =>
                    setValues({ ...values, [k]: e.target.value })
                  }
                />
              )}
              <span>
                {checked ? money(Math.round(preview * 100) || 0) : "—"}
              </span>
            </div>
          );
        })}
      </fieldset>
      <small className="muted">
        Preview is approximate; the server allocates rounding differences
        exactly.{type === "percentage" && ` Entered: ${weights}%`}
        {type === "exact" && ` Entered: ₹${weights}`}
      </small>
    </Form>
  );
}
