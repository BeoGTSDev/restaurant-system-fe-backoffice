"use client";
import { useState } from "react";
import { elapsed, progressPercent, progressTone, remainingSeconds, countdown, statusChangedAt, itemNoteWithoutDietaryAlert } from "../presentation";
import type { Station, KitchenItem, TableTicket } from "../types";
import Empty from "./Empty";


export default function ExpectedBoard({ tables, selected, onSelect, mode, filter, onFilter, onClear }: {
  tables: TableTicket[];
  selected: number[]; onSelect: (id: number) => void; mode: string; filter: string; onFilter: (value: string) => void; onClear: () => void;
}) {
  const [page, setPage] = useState(1);
  // Screen action: runs the matches step. It reads page state, may call the backend, and updates the UI state.
  const matches = (item: KitchenItem) => {
    if (mode === "desserts" && !/dessert|pastry|cake|ice cream/i.test(item.categoryName)) return false;
    if (mode === "fired" && !["Fired","Cooking","Pickup","Ready","Remake"].includes(item.status)) return false;
    if (filter === "new") return item.status === "Pending";
    if (filter === "overtime") return item.status === "Cooking" && Boolean(item.cookingAt) && remainingSeconds(item) < 0;
    if (filter === "cooking") return item.status === "Cooking";
    if (filter === "pickup") return ["Pickup","Ready"].includes(item.status);
    if (filter === "remake") return item.status === "Remake" || item.priority === "REMAKE";
    return true;
  };
  const visibleTables = tables.map(table => ({ ...table, items: table.items.filter(matches) })).filter(table => table.items.length);
  const totalPages = Math.max(1, Math.ceil(visibleTables.length / 5));
  const safePage = Math.min(page, totalPages);
  const pageTables = visibleTables.slice((safePage - 1) * 5, safePage * 5);
  // Screen action: runs the filter count step. It reads page state, may call the backend, and updates the UI state.
  const filterCount = (value:string) => tables.flatMap(table => table.items).filter(item => value === "all" || (value === "new" && item.status === "Pending") || (value === "overtime" && item.status === "Cooking" && Boolean(item.cookingAt) && remainingSeconds(item) < 0) || (value === "cooking" && item.status === "Cooking") || (value === "pickup" && ["Pickup","Ready"].includes(item.status)) || (value === "remake" && (item.status === "Remake" || item.priority === "REMAKE"))).length;
  return <><div className="queueTools"><div>{["all","new","overtime","cooking","pickup","remake"].map(value =>
    <button key={value} className={filter === value ? "active" : ""} onClick={() => { setPage(1); onFilter(value); }}><b>{filterCount(value)}</b><span>{value}</span></button>)}</div>
    <div className={`selectionControls ${selected.length ? "enabled" : "disabled"}`}><b>{selected.length} selected</b><button disabled={!selected.length} onClick={onClear}>Deselect all</button></div>
    <aside>{selected.length > 0 && <><b>{selected.length} selected</b><button onClick={onClear}>Deselect all</button></>}<span className="pager"><button onClick={() => setPage(1)} disabled={safePage === 1}>≪</button><button onClick={() => setPage(value => Math.max(1, value - 1))} disabled={safePage === 1}>‹</button><b>{safePage} / {totalPages}</b><button onClick={() => setPage(value => Math.min(totalPages, value + 1))} disabled={safePage === totalPages}>›</button><button onClick={() => setPage(totalPages)} disabled={safePage === totalPages}>≫</button></span></aside></div>
  {!visibleTables.length ? <Empty /> : <section className={`expectedGrid ${mode === "history" ? "historyGrid" : ""}`}>{pageTables.map(ticket => {
    const ready = ticket.items.filter(item => item.status === "Ready").length;
    const allReady = ready === ticket.items.length;
    const late = ticket.items.some(item => item.status === "Cooking" && Boolean(item.cookingAt) && remainingSeconds(item) < 0);
    return <article id={`ticket-${ticket.tableId}`} className={`tableTicket ${late ? "late" : ""} ${allReady ? "complete" : ""}`} key={ticket.billId || ticket.orderId || ticket.tableId}>
      <div className="ticketHead">
        <div><p>{String(ticket.nationality || ticket.guestLanguage || "--").slice(0,3).toUpperCase()} / {ticket.guestCount || "?"} GUESTS</p><h2>{ticket.tableName}</h2></div>
        <div className="ticketOrderer"><small>LAST ORDER BY</small><b>{ticket.orderedByName || "Staff"}</b></div>
        <div className="ticketTime"><b>{mode === "history" ? Number(ticket.durationMinutes || 0) : elapsed(ticket.billCreatedAt || ticket.earliestExpectedAt || new Date().toISOString())}</b><span>{mode === "history" ? "TOTAL MIN" : "BILL MIN"}</span></div>
      </div>
      {ticket.allergies.length > 0 && <div className="allergyHeader"><span>{ticket.allergies.join(" / ")}</span></div>}
      {ticket.tableNote && <div className={`requestHeader request-${ticket.tableNote.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}><span>{ticket.tableNote}</span></div>}
      <div className="courseStrip">{(ticket.courseTiming || "ALL_NOW").replace("_", " ")}</div>
      <div className="ticketItems">{ticket.items.slice().sort((left, right) => left.stationName.localeCompare(right.stationName) || left.id - right.id).map((item, index, sortedItems) => <div data-station={item.stationName} onClick={() => onSelect(item.id)} className={`expectedItem ${index === 0 || sortedItems[index - 1].stationName !== item.stationName ? "stationStart" : ""} ${item.status.toLowerCase()} ${selected.includes(item.id) ? "selected" : ""} ${mode === "history" ? "historyItem" : ""}`} key={item.id}>
        {mode !== "history" && item.cookingAt && <span className={`progressFill ${progressTone(item)}`} style={{ width: `${progressPercent(item)}%` }} />}
        {(index === 0 || sortedItems[index - 1].stationName !== item.stationName) && <span className="stationLabel" aria-label={`Station group: ${item.stationName}`} />}
        <span className="qty">{item.quantity}</span>
        <div><b>{item.productName}</b>{itemNoteWithoutDietaryAlert(item.note) && <small>{itemNoteWithoutDietaryAlert(item.note)}</small>}</div>
        <div className="itemState">
          <time>{mode === "history" ? statusChangedAt(item) : item.status === "Cooking" ? countdown(item) : statusChangedAt(item)}</time>
          <em>{item.status}</em>
        </div>
      </div>)}</div>
    </article>;
  })}</section>}</>;
}
