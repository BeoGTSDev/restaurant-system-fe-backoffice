"use client";
import { progressPercent, progressTone, remainingSeconds, countdown } from "../presentation";
import type { KitchenItem } from "../types";


export default function StationBoard({ items, updating, selected, onSelect }: { items: KitchenItem[]; updating: number | null; selected: number[]; onSelect: (id: number) => void }) {
  const groups = [
    { title: "Waiting", statuses: ["Pending", "Fired", "Remake"] },
    { title: "Cooking", statuses: ["Cooking"] },
    { title: "Pickup", statuses: ["Pickup", "Ready"] }
  ];
  return <section className="stationBoard">{groups.map(group => <div className="stationColumn" key={group.title}>
    <header><h2>{group.title}</h2><span>{items.filter(item => group.statuses.includes(item.status)).length}</span></header>
    <div className="stationList">{items.filter(item => group.statuses.includes(item.status)).map(item =>
      <article onClick={() => !updating && onSelect(item.id)} className={`stationCard ${item.overdue ? "overdue" : ""} ${item.status.toLowerCase()} ${selected.includes(item.id) ? "selected" : ""}`} key={item.id}>
        {item.status === "Cooking" && <span
          className={`stationProgress ${progressTone(item)}`}
          style={{ width: `${progressPercent(item)}%` }}
        />}
        <div className="stationCardRow">
          <div className="stationTable"><b>{item.tableName}</b><small>#{item.orderNumber || "-"}</small></div>
          <b>{item.quantity}</b>
          <div className="stationDish"><h3>{item.productName}</h3>{item.note && <small>{item.note}</small>}</div>
          <div className="stationState">{item.status === "Cooking" && <time className={remainingSeconds(item) < 0 ? "late" : ""}>{countdown(item)}</time>}<em>{item.status}</em></div>
        </div>
      </article>)}</div>
  </div>)}</section>;
}
