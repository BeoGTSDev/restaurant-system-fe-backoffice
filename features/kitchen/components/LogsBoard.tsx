"use client";
import type { KitchenEvent } from "../types";


export default function LogsBoard({ events, filter, onFilter, onOpen }: { events: KitchenEvent[]; filter: string; onFilter:(value:string)=>void; onOpen:(event:KitchenEvent)=>void | Promise<void> }) {
  const statuses = ["all","Pending","Fired","Cooking","Pickup","Served","Remake","Cancelled"];
  const visible = filter === "all" ? events : events.filter(event => event.toStatus.toLowerCase() === filter.toLowerCase());
  return <section className="logsPage"><div className="logFilters">{statuses.map(status => <button className={filter.toLowerCase() === status.toLowerCase() ? "active" : ""} onClick={() => onFilter(status)} key={status}>{status}</button>)}</div>
    <div className="logTable"><header><span>Time</span><span>Table</span><span>Item</span><span>Dish name</span><span>Status</span><span>Action by</span></header>
    {visible.map(event => <article role="button" tabIndex={0} onClick={() => onOpen(event)} onKeyDown={key => key.key === "Enter" && onOpen(event)} key={event.id}><time>{new Date(event.createdAt).toLocaleString("en-GB")}</time><b>{event.tableId}</b><span>#{event.orderItemId}</span><strong>{event.productName || `Item #${event.orderItemId}`}</strong><em>{event.toStatus}</em><span>{event.performerName || "System"}</span></article>)}</div></section>;
}
