import React from "react";
import {Wallet} from "lucide-react";

export function Stat({ label, value, icon: Icon = Wallet, accent = false }) {
  return (
    <article className={"stat " + (accent ? "accent" : "")}>
      <div className="stat-icon">
        <Icon size={21} />
      </div>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}
