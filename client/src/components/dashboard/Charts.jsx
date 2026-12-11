import React from "react";
import {money} from "../../api";
import {palette, cap} from "../../constants";
import {Empty} from "../common/State";

export function Charts({ monthly = [], category = [] }) {
  const max = Math.max(1, ...monthly.map((x) => x.amount));
  const total = category.reduce((s, x) => s + x.amount, 0);
  let offset = 0;
  const stops = category.map((x, i) => {
    const start = offset;
    offset += total ? (x.amount / total) * 100 : 0;
    return `${palette[i % palette.length]} ${start}% ${offset}%`;
  });
  return (
    <>
      <article className="panel bars-panel">
        <h2>Spending over time</h2>
        <p className="muted">Your monthly expense shares</p>
        {monthly.length ? (
          <div
            className="bars"
            role="img"
            aria-label={monthly
              .map((x) => `${x.month}: ${money(x.amount)}`)
              .join(", ")}
          >
            {monthly.slice(-12).map((x) => (
              <div className="bar-col" key={x.month}>
                <small>{money(x.amount)}</small>
                <div className="bar-track">
                  <div style={{ height: `${(x.amount / max) * 100}%` }} />
                </div>
                <span>{x.month}</span>
              </div>
            ))}
          </div>
        ) : (
          <Empty>No spending recorded yet.</Empty>
        )}
      </article>
      <article className="panel category">
        <h2>Spending breakdown</h2>
        <p className="muted">By expense category</p>
        <div
          className="donut"
          style={{
            background: total
              ? `conic-gradient(${stops.join(",")})`
              : "#e4ebe6",
          }}
        >
          <div>
            <small>Total</small>
            <strong>{money(total)}</strong>
          </div>
        </div>
        {category.map((x, i) => (
          <div className="legend" key={x.category}>
            <span>
              <i style={{ background: palette[i % palette.length] }} />
              {cap(x.category)}
            </span>
            <b>{money(x.amount)}</b>
          </div>
        ))}
      </article>
    </>
  );
}
